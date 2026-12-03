import fs from "node:fs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { GoogleGenAI, Type } from "@google/genai";
import os from "node:os";
import path$1 from "node:path";
import crypto from "node:crypto";
//#region server/aiProvider.ts
const DEFAULT_PRIMARY_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_FALLBACK_MODELS = ["gemini-3-flash-preview", "gemini-flash-latest"];
const DEFAULT_TIMEOUT_MS = 75e3;
function resolveServerAIConfig() {
	const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
	const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_PRIMARY_MODEL;
	const envFallbacks = (process.env.GEMINI_FALLBACK_MODELS || "").split(",").map((m) => m.trim()).filter(Boolean);
	const fallbackModels = (envFallbacks.length > 0 ? envFallbacks : DEFAULT_FALLBACK_MODELS).filter((m) => m !== modelName);
	if (!apiKey) return {
		configured: false,
		setupMessage: "GEMINI_API_KEY is not configured in server .env. Add GEMINI_API_KEY=<your_key> in project root .env to enable live AI."
	};
	return {
		configured: true,
		config: {
			provider: "gemini",
			apiKey,
			modelName,
			fallbackModels,
			timeoutMs: DEFAULT_TIMEOUT_MS
		}
	};
}
function createGeminiClient(apiKey, timeoutMs = DEFAULT_TIMEOUT_MS) {
	return new GoogleGenAI({
		apiKey,
		httpOptions: { timeout: timeoutMs }
	});
}
const rateBuckets = /* @__PURE__ */ new Map();
function checkAIRateLimit(clientKey, maxRequests = 30, windowMs = 6e4) {
	const now = Date.now();
	const key = clientKey || "anonymous";
	const prev = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
	if (prev.length >= maxRequests) {
		const oldest = prev[0] || now;
		const resetInSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1e3));
		rateBuckets.set(key, prev);
		return {
			allowed: false,
			remaining: 0,
			resetInSeconds
		};
	}
	prev.push(now);
	rateBuckets.set(key, prev);
	return {
		allowed: true,
		remaining: maxRequests - prev.length,
		resetInSeconds: 60
	};
}
function logAIEvent(meta) {
	const summary = `[Rebuild AI] route=${meta.route} provider=${meta.provider} model=${meta.model} ok=${meta.ok} ms=${meta.durationMs}${meta.errorCode ? ` code=${meta.errorCode}` : ""}`;
	if (meta.ok) console.info(summary);
	else console.warn(summary);
}
function buildFriendlyAIError(err, modelName) {
	const errStr = String(err?.message || err);
	if (errStr.includes("API_KEY_INVALID") || errStr.includes("API key not valid") || errStr.includes("401") || errStr.includes("403")) return {
		code: "INVALID_API_KEY",
		message: "Configured Gemini API key is invalid or lacks permission."
	};
	if (errStr.includes("AI_TIMEOUT") || errStr.includes("timed out") || errStr.includes("AbortError")) return {
		code: "AI_TIMEOUT",
		message: `AI request to "${modelName}" timed out. Please try a shorter instruction or retry.`
	};
	if (errStr.includes("503") || errStr.includes("UNAVAILABLE") || errStr.includes("high demand")) return {
		code: "MODEL_UNAVAILABLE",
		message: `Model "${modelName}" is experiencing temporary high demand. Please retry in a few moments.`
	};
	if (errStr.includes("429") || errStr.includes("quota") || errStr.includes("RESOURCE_EXHAUSTED")) return {
		code: "QUOTA_EXHAUSTED",
		message: "AI API quota limit reached. Please wait briefly before retrying."
	};
	if (errStr.includes("model not found") || errStr.includes("404")) return {
		code: "MODEL_NOT_FOUND",
		message: `Model "${modelName}" was not found or is unavailable for this API key.`
	};
	return {
		code: "GENERATION_ERROR",
		message: errStr || "AI service returned an unexpected error."
	};
}
function parseSafeJsonResponse(rawText) {
	const trimmed = (rawText || "").trim();
	if (!trimmed) throw new Error("AI response was empty.");
	const attempts = [trimmed];
	const unfenced = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
	if (unfenced !== trimmed) attempts.push(unfenced);
	const firstBrace = unfenced.indexOf("{");
	const lastBrace = unfenced.lastIndexOf("}");
	if (firstBrace >= 0 && lastBrace > firstBrace) attempts.push(unfenced.slice(firstBrace, lastBrace + 1));
	for (const candidate of attempts) try {
		return JSON.parse(candidate);
	} catch {}
	throw new Error("AI response could not be parsed as valid JSON.");
}
function isRetryableTransientError(err) {
	const errStr = String(err?.message || err);
	return err?.status === 503 || errStr.includes("503") || errStr.includes("high demand") || errStr.includes("UNAVAILABLE") || errStr.includes("parsed as valid JSON") || errStr.includes("empty") || errStr.includes("AI_TIMEOUT");
}
function isModelUnavailableForFallback(err) {
	const errStr = String(err?.message || err);
	const status = err?.status;
	return status === 503 || status === 404 || errStr.includes("503") || errStr.includes("UNAVAILABLE") || errStr.includes("high demand") || errStr.includes("404") || errStr.includes("not found") || errStr.includes("no longer available");
}
async function withTimeout(promise, timeoutMs) {
	let timer;
	try {
		return await Promise.race([promise, new Promise((_, reject) => {
			timer = setTimeout(() => reject(/* @__PURE__ */ new Error(`AI_TIMEOUT after ${timeoutMs}ms`)), timeoutMs);
		})]);
	} finally {
		if (timer) clearTimeout(timer);
	}
}
async function callAIWithRetry(fn, maxAttempts = 2) {
	let lastErr;
	for (let attempt = 1; attempt <= maxAttempts; attempt++) try {
		return await fn();
	} catch (err) {
		lastErr = err;
		if (!isRetryableTransientError(err) || attempt === maxAttempts) throw err;
		if (attempt < maxAttempts) await new Promise((r) => setTimeout(r, 700 * attempt));
	}
	throw lastErr;
}
/**
* Executes a Gemini generation callback against the configured primary model first,
* falling back cleanly to secondary Gemini models ONLY when the primary returns transient
* 503 high-demand or 404 unavailability (never silently bypassing invalid API keys).
*/
async function executeAIWithModelFallback(config, route, runner) {
	const candidates = [config.modelName, ...config.fallbackModels || []];
	const timeoutMs = config.timeoutMs || DEFAULT_TIMEOUT_MS;
	let lastErr;
	for (let i = 0; i < candidates.length; i++) {
		const model = candidates[i];
		const started = Date.now();
		try {
			const result = await callAIWithRetry(() => withTimeout(runner(model), timeoutMs), i === 0 ? 2 : 1);
			logAIEvent({
				route,
				provider: config.provider,
				model,
				durationMs: Date.now() - started,
				ok: true
			});
			return {
				result,
				modelUsed: model
			};
		} catch (err) {
			lastErr = err;
			const mapped = buildFriendlyAIError(err, model);
			logAIEvent({
				route,
				provider: config.provider,
				model,
				durationMs: Date.now() - started,
				ok: false,
				errorCode: mapped.code
			});
			if (!isModelUnavailableForFallback(err)) throw err;
		}
	}
	throw lastErr;
}
/**
* Live 6-step diagnostic verifying real AI credentials, provider reachability,
* model access, response parsing, and structured schema validation.
*/
async function testAIConnection() {
	const started = Date.now();
	const resolved = resolveServerAIConfig();
	if (!resolved.configured || !resolved.config) return {
		success: false,
		provider: "gemini",
		modelConfigured: process.env.GEMINI_MODEL?.trim() || DEFAULT_PRIMARY_MODEL,
		latencyMs: Date.now() - started,
		checks: {
			credentialsAvailable: false,
			providerReachable: false,
			modelAccessible: false,
			minimalPromptSucceeded: false,
			jsonParsed: false,
			schemaValidated: false
		},
		message: resolved.setupMessage || "GEMINI_API_KEY is missing in project root .env."
	};
	const ai = createGeminiClient(resolved.config.apiKey, 25e3);
	const testSchema = {
		type: "object",
		properties: {
			status: { type: "string" },
			service: { type: "string" },
			ready: { type: "boolean" }
		},
		required: [
			"status",
			"service",
			"ready"
		]
	};
	try {
		const { result, modelUsed } = await executeAIWithModelFallback({
			...resolved.config,
			timeoutMs: 25e3
		}, "/api/ai/test", async (model) => {
			const parsed = parseSafeJsonResponse((await ai.models.generateContent({
				model,
				contents: "Respond strictly with JSON verifying AI connectivity: {\"status\":\"ok\",\"service\":\"rebuild-ai\",\"ready\":true}",
				config: {
					responseMimeType: "application/json",
					responseSchema: testSchema,
					temperature: 0
				}
			})).text || "");
			if (typeof parsed.status !== "string" || typeof parsed.service !== "string" || typeof parsed.ready !== "boolean") throw new Error("Structured test response failed schema validation.");
			return parsed;
		});
		return {
			success: true,
			provider: "gemini",
			modelConfigured: resolved.config.modelName,
			modelUsed,
			latencyMs: Date.now() - started,
			checks: {
				credentialsAvailable: true,
				providerReachable: true,
				modelAccessible: true,
				minimalPromptSucceeded: Boolean(result.ready),
				jsonParsed: true,
				schemaValidated: true
			},
			message: `Verified Gemini connection (${modelUsed}) in ${Date.now() - started}ms.`
		};
	} catch (err) {
		const mapped = buildFriendlyAIError(err, resolved.config.modelName);
		const isAuthErr = mapped.code === "INVALID_API_KEY";
		const isModelErr = mapped.code === "MODEL_NOT_FOUND" || mapped.code === "MODEL_UNAVAILABLE";
		return {
			success: false,
			provider: "gemini",
			modelConfigured: resolved.config.modelName,
			latencyMs: Date.now() - started,
			checks: {
				credentialsAvailable: !isAuthErr,
				providerReachable: !isAuthErr,
				modelAccessible: !isModelErr && !isAuthErr,
				minimalPromptSucceeded: false,
				jsonParsed: false,
				schemaValidated: false
			},
			message: mapped.message
		};
	}
}
//#endregion
//#region server/urlImportService.ts
const MAX_REDIRECTS = 3;
const REQUEST_TIMEOUT_MS = 1e4;
const MAX_HTML_BYTES = 15e5;
/**
* Checks whether an IPv4 address falls into any private, loopback, link-local,
* CGNAT, documentation, or reserved range.
*/
function isPrivateOrReservedIPv4(ip) {
	const parts = ip.split(".").map((n) => Number(n));
	if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
	const [a, b, c] = parts;
	if (a === 0) return true;
	if (a === 10) return true;
	if (a === 100 && b >= 64 && b <= 127) return true;
	if (a === 127) return true;
	if (a === 169 && b === 254) return true;
	if (a === 172 && b >= 16 && b <= 31) return true;
	if (a === 192 && b === 0 && c === 0) return true;
	if (a === 192 && b === 0 && c === 2) return true;
	if (a === 192 && b === 168) return true;
	if (a === 198 && (b === 18 || b === 19)) return true;
	if (a === 198 && b === 51 && c === 100) return true;
	if (a === 203 && b === 0 && c === 113) return true;
	if (a >= 224) return true;
	return false;
}
/**
* Checks whether an IPv6 address (including IPv4-mapped forms) is private/reserved.
*/
function isPrivateOrReservedIPv6(rawIp) {
	const ip = rawIp.toLowerCase().split("%")[0];
	if (ip === "::" || ip === "::1") return true;
	if (ip.startsWith("fe80:") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb")) return true;
	if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
	if (ip.startsWith("ff")) return true;
	if (ip.startsWith("2001:db8:")) return true;
	if (ip.startsWith("::ffff:")) {
		const rest = ip.slice(7);
		if (net.isIPv4(rest)) return isPrivateOrReservedIPv4(rest);
		const hexGroups = rest.split(":");
		if (hexGroups.length === 2) {
			const hi = parseInt(hexGroups[0], 16);
			const lo = parseInt(hexGroups[1], 16);
			if (!Number.isNaN(hi) && !Number.isNaN(lo)) return isPrivateOrReservedIPv4(`${hi >> 8 & 255}.${hi & 255}.${lo >> 8 & 255}.${lo & 255}`);
		}
		return true;
	}
	return false;
}
function isPrivateOrReservedIP(ip) {
	const version = net.isIP(ip);
	if (version === 4) return isPrivateOrReservedIPv4(ip);
	if (version === 6) return isPrivateOrReservedIPv6(ip);
	return true;
}
/**
* Strictly validates HTTP/HTTPS URLs, blocks local/private hosts, and resolves DNS
* to guarantee no private network / metadata IPs are targeted.
*/
async function validateAndResolvePublicUrl(rawInput) {
	const trimmed = (rawInput || "").trim();
	if (!trimmed || trimmed.length > 2048) return {
		ok: false,
		status: "invalid_url",
		message: "Please enter a valid http:// or https:// website URL."
	};
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		return {
			ok: false,
			status: "invalid_url",
			message: "Invalid URL format. Include the full protocol (for example, https://example.edu)."
		};
	}
	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return {
		ok: false,
		status: "invalid_url",
		message: "Only public HTTP and HTTPS URLs are permitted."
	};
	if (parsed.username || parsed.password) return {
		ok: false,
		status: "invalid_url",
		message: "URLs containing embedded credentials are not allowed."
	};
	if (parsed.port && parsed.port !== "80" && parsed.port !== "443") return {
		ok: false,
		status: "ssrf_blocked",
		message: "Custom non-web ports are blocked for security reasons. Use standard ports 80 or 443."
	};
	const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
	if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".arpa") || /^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) return {
		ok: false,
		status: "ssrf_blocked",
		message: "Localhost, internal, and private hostnames are blocked for security."
	};
	const bareHost = host.replace(/^\[|\]$/g, "");
	if (net.isIP(bareHost)) {
		if (isPrivateOrReservedIP(bareHost)) return {
			ok: false,
			status: "ssrf_blocked",
			message: "Private or reserved IP addresses cannot be accessed."
		};
		return {
			ok: true,
			url: parsed,
			resolvedAddress: bareHost,
			family: net.isIPv6(bareHost) ? 6 : 4
		};
	}
	let records;
	try {
		records = await dns.lookup(bareHost, {
			all: true,
			verbatim: true
		});
	} catch {
		return {
			ok: false,
			status: "invalid_url",
			message: `Could not resolve hostname "${bareHost}". Check the web address and try again.`
		};
	}
	if (!records || records.length === 0) return {
		ok: false,
		status: "invalid_url",
		message: `No public DNS records found for "${bareHost}".`
	};
	for (const rec of records) if (isPrivateOrReservedIP(rec.address)) return {
		ok: false,
		status: "ssrf_blocked",
		message: `Blocked connection to "${bareHost}" because it resolves to a private/reserved address.`
	};
	const preferred = records.find((rec) => rec.family === 4) || records[0];
	return {
		ok: true,
		url: parsed,
		resolvedAddress: preferred.address,
		family: preferred.family === 6 ? 6 : 4
	};
}
/**
* Fetches an HTML document connecting directly to the validated DNS IP address,
* manually checking every redirect hop against SSRF rules.
*/
async function fetchHtmlSafely(initialUrl) {
	let currentUrl = initialUrl;
	for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
		const check = await validateAndResolvePublicUrl(currentUrl);
		if (!check.ok) return check;
		const { url, resolvedAddress, family } = check;
		const isHttps = url.protocol === "https:";
		const transport = isHttps ? https : http;
		const response = await new Promise((resolve) => {
			const req = transport.request({
				host: resolvedAddress,
				port: url.port ? Number(url.port) : isHttps ? 443 : 80,
				path: `${url.pathname}${url.search}`,
				method: "GET",
				servername: isHttps ? url.hostname : void 0,
				family,
				headers: {
					Host: url.host,
					"User-Agent": "Rebuild-LayoutAnalyzer/1.0",
					Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
					"Accept-Language": "en-US,en;q=0.8"
				},
				timeout: REQUEST_TIMEOUT_MS
			}, (res) => {
				const status = res.statusCode || 0;
				if (status >= 300 && status < 400 && res.headers.location) {
					res.resume();
					resolve({
						kind: "redirect",
						location: String(res.headers.location)
					});
					return;
				}
				if (status === 401 || status === 403 || status === 407 || status === 429) {
					res.resume();
					resolve({
						kind: "blocked",
						code: status,
						reason: `Target website returned HTTP ${status} and restricts automated access.`
					});
					return;
				}
				if (status >= 400) {
					res.resume();
					resolve({
						kind: "err",
						message: `Website returned HTTP status ${status}.`
					});
					return;
				}
				const contentType = String(res.headers["content-type"] || "").toLowerCase();
				if (contentType && !contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
					res.resume();
					resolve({
						kind: "err",
						message: `Unsupported content type "${contentType.split(";")[0]}". Only HTML pages can be analyzed.`
					});
					return;
				}
				let total = 0;
				const chunks = [];
				let finished = false;
				res.on("data", (chunk) => {
					if (finished) return;
					total += chunk.length;
					if (total > MAX_HTML_BYTES) {
						finished = true;
						res.destroy();
						resolve({
							kind: "ok",
							html: Buffer.concat(chunks).toString("utf8")
						});
						return;
					}
					chunks.push(chunk);
				});
				res.on("end", () => {
					if (finished) return;
					finished = true;
					resolve({
						kind: "ok",
						html: Buffer.concat(chunks).toString("utf8")
					});
				});
				res.on("error", (e) => {
					if (finished) return;
					finished = true;
					resolve({
						kind: "err",
						message: e.message || "Network read error."
					});
				});
			});
			req.on("timeout", () => {
				req.destroy();
				resolve({
					kind: "err",
					message: "Request timed out after 10 seconds."
				});
			});
			req.on("error", (e) => {
				resolve({
					kind: "err",
					message: e.message || "Failed to connect to remote host."
				});
			});
			req.end();
		});
		if (response.kind === "redirect") {
			try {
				currentUrl = new URL(response.location, url).toString();
			} catch {
				return {
					ok: false,
					status: "invalid_url",
					message: "Received an invalid redirect location."
				};
			}
			continue;
		}
		if (response.kind === "blocked") return {
			ok: false,
			status: "blocked",
			message: response.reason
		};
		if (response.kind === "err") return {
			ok: false,
			status: "fetch_failed",
			message: response.message
		};
		return {
			ok: true,
			finalUrl: url,
			html: response.html
		};
	}
	return {
		ok: false,
		status: "fetch_failed",
		message: "Too many redirects while resolving the target URL."
	};
}
function decodeHtmlEntities(input) {
	return input.replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, "\"").replace(/&#039;|&apos;/gi, "'").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
}
function stripTags(html) {
	return decodeHtmlEntities(html.replace(/<[^>]+>/g, " "));
}
function sanitizeUnsafeHtml(raw) {
	return raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, "").replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, "").replace(/<(object|embed|applet)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/javascript:/gi, "#blocked:");
}
function escapeHtml(text) {
	return (text || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function detectBlockedChallenge(html) {
	const lower = html.toLowerCase();
	if (lower.includes("cf-browser-verification") || lower.includes("challenge-platform") || lower.includes("cf-turnstile") || lower.includes("<title>just a moment...</title>") || lower.includes("<title>attention required!</title>")) return "This site uses an anti-bot verification challenge that Rebuild respects and does not bypass.";
	if ((lower.includes("g-recaptcha") || lower.includes("h-captcha")) && stripTags(html).length < 500) return "This page is gated behind human verification or CAPTCHA protection.";
	if (lower.includes("access denied") && lower.includes("you don't have permission to access")) return "Access to this site is restricted by its server policy.";
	return null;
}
/**
* Extracts typography, palette, navigation, hero, and section hierarchy
* from sanitized HTML without executing remote JavaScript.
*/
function analyzeSanitizedHtml(rawHtml, finalUrl) {
	const cleaned = sanitizeUnsafeHtml(rawHtml);
	const titleMatch = cleaned.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
	const rawTitle = titleMatch ? stripTags(titleMatch[1]) : finalUrl.hostname;
	const siteTitle = rawTitle.split(/\s[|\-–—]\s/)[0]?.trim().slice(0, 64) || finalUrl.hostname;
	const descMatch = cleaned.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) || cleaned.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
	const description = descMatch ? decodeHtmlEntities(descMatch[1]).slice(0, 220) : `Editable layout inspired by the structure and visual rhythm of ${finalUrl.hostname}.`;
	const navRegionMatch = cleaned.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/i) || cleaned.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i);
	const navLinks = [];
	if (navRegionMatch) {
		const linkMatches = navRegionMatch[1].matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi);
		const seen = /* @__PURE__ */ new Set();
		for (const m of linkMatches) {
			const label = stripTags(m[2]).slice(0, 28);
			if (label && label.length >= 2 && !seen.has(label.toLowerCase())) {
				seen.add(label.toLowerCase());
				navLinks.push({
					label,
					url: "#section-" + (navLinks.length + 1)
				});
			}
			if (navLinks.length >= 6) break;
		}
	}
	if (navLinks.length === 0) navLinks.push({
		label: "Overview",
		url: "#section-1"
	}, {
		label: "Features",
		url: "#section-2"
	}, {
		label: "Contact",
		url: "#footer"
	});
	const h1Match = cleaned.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
	const heroHeading = (h1Match ? stripTags(h1Match[1]).slice(0, 96) : "") || siteTitle;
	const pMatches = Array.from(cleaned.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)).map((m) => stripTags(m[1])).filter((t) => t.length >= 28 && t.length <= 240);
	const heroSubheading = pMatches[0] || description;
	const h2Matches = Array.from(cleaned.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)).map((m) => stripTags(m[1])).filter((t) => t.length >= 3 && t.length <= 80);
	const uniqueHeadings = [];
	for (const h of h2Matches) {
		if (!uniqueHeadings.some((u) => u.toLowerCase() === h.toLowerCase())) uniqueHeadings.push(h);
		if (uniqueHeadings.length >= 8) break;
	}
	const sections = [];
	if (uniqueHeadings.length > 0) for (let i = 0; i < Math.min(3, Math.ceil(uniqueHeadings.length / 2)); i++) {
		const slice = uniqueHeadings.slice(i * 3, i * 3 + 3);
		sections.push({
			heading: slice[0] || `Section ${i + 1}`,
			summary: pMatches[i + 1] || "Editable structured content section reconstructed from the analyzed page.",
			items: slice.length > 1 ? slice : [
				"Core Highlights",
				"Structured Content",
				"Responsive Layout"
			]
		});
	}
	else sections.push({
		heading: "Key Highlights",
		summary: heroSubheading,
		items: [
			"Structured Navigation",
			"Responsive Grid Layout",
			"Customizable Typography"
		]
	});
	const hexCounts = /* @__PURE__ */ new Map();
	for (const m of cleaned.matchAll(/#([0-9a-f]{6})\b/gi)) {
		const hex = `#${m[1].toUpperCase()}`;
		if (hex === "#FFFFFF" || hex === "#000000" || hex === "#FAFAFA") continue;
		hexCounts.set(hex, (hexCounts.get(hex) || 0) + 1);
	}
	const topColors = Array.from(hexCounts.entries()).sort((a, b) => b[1] - a[1]).map(([c]) => c);
	const primary = topColors[0] || "#202636";
	const accent = topColors[1] || topColors[0] || "#6D28D9";
	const fontMatches = Array.from(cleaned.matchAll(/font-family\s*:\s*['"]?([a-zA-Z0-9\s-]+)['"]?/gi)).map((m) => m[1].trim()).filter((f) => ![
		"inherit",
		"sans-serif",
		"serif",
		"monospace",
		"system-ui"
	].includes(f.toLowerCase()));
	const fonts = Array.from(new Set(fontMatches)).slice(0, 3);
	if (fonts.length === 0) fonts.push("Inter");
	const corpus = `${rawTitle} ${description} ${uniqueHeadings.join(" ")}`.toLowerCase();
	let detectedLayout = "saas";
	if (/college|university|institute|admissions|departments|syllabus|faculty/.test(corpus)) detectedLayout = "institution";
	else if (/shop|cart|price|buy|product|deal|store|checkout/.test(corpus)) detectedLayout = "commerce";
	else if (/feed|followers|profile|community|stories|post/.test(corpus)) detectedLayout = "social";
	else if (/journal|article|essay|blog|magazine|studio/.test(corpus)) detectedLayout = "editorial";
	const warnings = ["Imported as an editable structural reconstruction (external scripts stripped; third-party brand images omitted for permission safety)."];
	if (stripTags(cleaned).length < 180) warnings.push("The target page appears heavily client-rendered. Review or enrich sections inside Website Studio.");
	return {
		sourceUrl: finalUrl.toString(),
		hostname: finalUrl.hostname,
		title: siteTitle,
		description,
		navLinks,
		heroHeading,
		heroSubheading,
		heroCta: "Explore More",
		sections,
		colors: {
			background: "#EEF1F6",
			surface: "#FFFFFF",
			primary: primary.startsWith("#") ? primary : "#202636",
			accent: accent.startsWith("#") ? accent : "#6D28D9",
			text: "#202636"
		},
		fonts,
		detectedLayout,
		warnings
	};
}
/**
* Generates clean, editable GrapesJS HTML & CSS from an ExtractedSiteAnalysis.
*/
function buildEditableDesignFromAnalysis(analysis) {
	const safeTitle = escapeHtml(analysis.title);
	const safeDesc = escapeHtml(analysis.heroSubheading);
	const safeHero = escapeHtml(analysis.heroHeading);
	const accent = /^#[0-9a-fA-F]{6}$/.test(analysis.colors.accent) ? analysis.colors.accent : "#6D28D9";
	const primary = /^#[0-9a-fA-F]{6}$/.test(analysis.colors.primary) ? analysis.colors.primary : "#202636";
	const fontPrimary = analysis.fonts[0] || "Inter";
	const navHtml = analysis.navLinks.map((l) => `<a href="${escapeHtml(l.url)}" class="vfi-nav-link">${escapeHtml(l.label)}</a>`).join("\n        ");
	const sectionHtml = analysis.sections.map((sec, idx) => {
		const cardsHtml = sec.items.map((item, cIdx) => `
          <article class="vfi-card">
            <span class="vfi-card-index">0${cIdx + 1}</span>
            <h3>${escapeHtml(item)}</h3>
            <p>Customize this content block, replace imagery, or adjust layout properties directly inside Website Studio.</p>
          </article>`).join("");
		return `
      <section id="section-${idx + 1}" class="vfi-section ${idx % 2 === 0 ? "vfi-sec-white" : "vfi-sec-tint"}">
        <div class="vfi-container">
          <div class="vfi-sec-head">
            <span class="vfi-kicker">Section 0${idx + 1}</span>
            <h2>${escapeHtml(sec.heading)}</h2>
            <p>${escapeHtml(sec.summary)}</p>
          </div>
          <div class="vfi-card-grid">${cardsHtml}
          </div>
        </div>
      </section>`;
	}).join("\n");
	return {
		html: `
<body>
  <header class="vfi-header">
    <div class="vfi-container vfi-header-row">
      <div class="vfi-brand">${safeTitle}</div>
      <nav class="vfi-nav">
        ${navHtml}
      </nav>
      <a href="#section-1" class="vfi-header-cta">${escapeHtml(analysis.heroCta)}</a>
    </div>
  </header>

  <main>
    <section class="vfi-hero">
      <div class="vfi-container vfi-hero-grid">
        <div>
          <div class="vfi-source-badge">${escapeHtml(analysis.detectedLayout.toUpperCase())} LAYOUT · ${escapeHtml(analysis.hostname)}</div>
          <h1 class="vfi-h1">${safeHero}</h1>
          <p class="vfi-lead">${safeDesc}</p>
          <div class="vfi-hero-actions">
            <a href="#section-1" class="vfi-btn-primary">${escapeHtml(analysis.heroCta)}</a>
            <a href="#footer" class="vfi-btn-secondary">Learn More</a>
          </div>
        </div>
        <div class="vfi-hero-frame">
          <div class="vfi-frame-label">Reconstructed Media Frame</div>
          <p>Replace this placeholder slot with your authorized photography, product visuals, or 3D web blocks.</p>
        </div>
      </div>
    </section>
    ${sectionHtml}
  </main>

  <footer id="footer" class="vfi-footer">
    <div class="vfi-container vfi-footer-row">
      <div>
        <strong>${safeTitle}</strong>
        <p>${escapeHtml(analysis.description)}</p>
      </div>
      <div class="vfi-footer-links">
        ${navHtml}
      </div>
    </div>
  </footer>
</body>`,
		css: `
* { box-sizing: border-box; }
body { margin: 0; font-family: '${fontPrimary}', 'Inter', system-ui, sans-serif; background: #EEF1F6; color: #202636; line-height: 1.6; }
a { text-decoration: none; color: inherit; }
.vfi-container { max-width: 1160px; margin: 0 auto; padding: 0 24px; }
.vfi-header { background: #FFFFFF; border-bottom: 1px solid #D9DEE8; position: sticky; top: 0; z-index: 20; }
.vfi-header-row { min-height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-top: 8px; padding-bottom: 8px; }
.vfi-brand { font-size: 18px; font-weight: 800; color: ${primary}; letter-spacing: -0.02em; }
.vfi-nav { display: flex; gap: 20px; flex-wrap: wrap; font-size: 13px; font-weight: 500; color: #4B5567; }
.vfi-nav-link:hover { color: ${accent}; }
.vfi-header-cta { background: ${accent}; color: #FFFFFF; font-size: 13px; font-weight: 600; padding: 8px 16px; border-radius: 8px; }
.vfi-hero { background: #FFFFFF; border-bottom: 1px solid #D9DEE8; padding: 72px 0; }
.vfi-hero-grid { display: grid; grid-template-columns: 1.25fr 0.9fr; gap: 36px; align-items: center; }
.vfi-source-badge { display: inline-block; font-size: 11px; font-weight: 700; color: ${accent}; background: #F4F6FA; border: 1px solid #D9DEE8; padding: 4px 10px; border-radius: 6px; margin-bottom: 14px; }
.vfi-h1 { font-size: 44px; line-height: 1.12; font-weight: 800; letter-spacing: -0.025em; margin: 0 0 16px; color: #202636; }
.vfi-lead { font-size: 16px; color: #4B5567; margin: 0 0 28px; max-width: 580px; }
.vfi-hero-actions { display: flex; gap: 12px; flex-wrap: wrap; }
.vfi-btn-primary { background: ${accent}; color: #FFFFFF; padding: 12px 22px; border-radius: 8px; font-size: 14px; font-weight: 600; }
.vfi-btn-secondary { background: #F4F6FA; border: 1px solid #D9DEE8; color: #202636; padding: 12px 22px; border-radius: 8px; font-size: 14px; font-weight: 600; }
.vfi-hero-frame { background: #F4F6FA; border: 2px dashed #C3CADA; border-radius: 14px; padding: 36px 24px; text-align: center; }
.vfi-frame-label { font-size: 13px; font-weight: 700; color: #202636; margin-bottom: 8px; }
.vfi-hero-frame p { font-size: 12px; color: #647084; margin: 0; }
.vfi-section { padding: 60px 0; border-bottom: 1px solid #D9DEE8; }
.vfi-sec-white { background: #FFFFFF; }
.vfi-sec-tint { background: #EEF1F6; }
.vfi-sec-head { max-width: 680px; margin-bottom: 28px; }
.vfi-kicker { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: ${accent}; margin-bottom: 6px; }
.vfi-sec-head h2 { margin: 0 0 8px; font-size: 28px; color: #202636; }
.vfi-sec-head p { margin: 0; font-size: 14px; color: #4B5567; }
.vfi-card-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.vfi-card { background: #FFFFFF; border: 1px solid #D9DEE8; border-radius: 12px; padding: 22px; }
.vfi-card-index { display: inline-block; font-size: 11px; font-weight: 700; color: ${accent}; margin-bottom: 8px; }
.vfi-card h3 { margin: 0 0 8px; font-size: 17px; color: #202636; }
.vfi-card p { margin: 0; font-size: 13px; color: #4B5567; }
.vfi-footer { background: #202636; color: #CBD5E1; padding: 44px 0; }
.vfi-footer-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; flex-wrap: wrap; }
.vfi-footer strong { display: block; color: #FFFFFF; font-size: 16px; margin-bottom: 6px; }
.vfi-footer p { margin: 0; font-size: 13px; color: #94A3B8; max-width: 420px; }
.vfi-footer-links { display: flex; gap: 18px; flex-wrap: wrap; font-size: 13px; }
@media (max-width: 900px) {
  .vfi-hero-grid, .vfi-card-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .vfi-h1 { font-size: 30px; }
}
`
	};
}
/**
* Optionally refines extracted DOM hierarchy via Gemini when GEMINI_API_KEY is available.
* Never alters core functionality if AI is absent or rate-limited.
*/
async function enrichAnalysisWithAI(analysis, apiKey, modelName = "gemini-3.5-flash-lite") {
	const resolved = resolveServerAIConfig();
	const effectiveKey = apiKey || resolved.config?.apiKey;
	if (!effectiveKey || !resolved.config) return analysis;
	try {
		const ai = createGeminiClient(effectiveKey, 8e3);
		const prompt = `Summarize this website structural snapshot into concise original placeholder section titles and descriptions. Keep JSON format:
{"heroHeading":"...","heroSubheading":"...","sections":[{"heading":"...","summary":"...","items":["...","...","..."]}]}
Input: Title="${analysis.title}", Description="${analysis.description}", Hero="${analysis.heroHeading}", Sections=${JSON.stringify(analysis.sections.slice(0, 3))}`;
		const { result: parsed } = await executeAIWithModelFallback({
			...resolved.config,
			apiKey: effectiveKey,
			modelName: modelName || resolved.config.modelName,
			timeoutMs: 8e3
		}, "/api/import-url:enrich", async (model) => {
			return parseSafeJsonResponse((await ai.models.generateContent({
				model,
				contents: prompt,
				config: {
					responseMimeType: "application/json",
					temperature: .2
				}
			})).text || "{}");
		});
		return {
			...analysis,
			heroHeading: parsed.heroHeading || analysis.heroHeading,
			heroSubheading: parsed.heroSubheading || analysis.heroSubheading,
			sections: Array.isArray(parsed.sections) && parsed.sections.length > 0 ? parsed.sections.slice(0, 3) : analysis.sections
		};
	} catch {
		return analysis;
	}
}
async function importWebsiteFromUrl(rawUrl, options) {
	const fetchRes = await fetchHtmlSafely(rawUrl);
	if (!fetchRes.ok) return {
		success: false,
		status: fetchRes.status,
		message: fetchRes.message,
		allowManualFallback: true
	};
	const blockReason = detectBlockedChallenge(fetchRes.html);
	if (blockReason) return {
		success: false,
		status: "blocked",
		message: blockReason,
		allowManualFallback: true
	};
	const refined = await enrichAnalysisWithAI(analyzeSanitizedHtml(fetchRes.html, fetchRes.finalUrl), options?.geminiApiKey, options?.geminiModel);
	const { html, css } = buildEditableDesignFromAnalysis(refined);
	return {
		success: true,
		status: "captured",
		message: `Analyzed layout structure from ${refined.hostname}. Review preview and customize in Website Studio.`,
		analysis: refined,
		html,
		css,
		suggestedTitle: `${refined.title} (Imported)`
	};
}
/**
* Generates an editable reconstruction from an uploaded screenshot and/or manual reference notes
* when a target site blocks automated access or when designing directly from a visual reference.
*/
async function buildDesignFromReferenceCapture(input) {
	const cleanTitle = (input.title || "").trim() || "Reference Inspired Site";
	const layoutType = input.layoutType || "saas";
	const hostname = (() => {
		try {
			return input.sourceUrl ? new URL(input.sourceUrl).hostname : "visual-reference";
		} catch {
			return "visual-reference";
		}
	})();
	let analysis = {
		sourceUrl: input.sourceUrl || "",
		hostname,
		title: cleanTitle,
		description: input.heroSubheading?.trim() || `Original editable website reconstructed from reference architecture (${layoutType}).`,
		navLinks: input.navItems && input.navItems.length > 0 ? input.navItems.slice(0, 6).map((label, i) => ({
			label: label.trim(),
			url: `#section-${i + 1}`
		})) : [
			{
				label: "Overview",
				url: "#section-1"
			},
			{
				label: "Sections",
				url: "#section-2"
			},
			{
				label: "Contact",
				url: "#footer"
			}
		],
		heroHeading: input.heroHeading?.trim() || (layoutType === "institution" ? `${cleanTitle} — Academic Excellence & Admissions` : layoutType === "commerce" ? `Shop Curated Collections at ${cleanTitle}` : `Welcome to ${cleanTitle}`),
		heroSubheading: input.heroSubheading?.trim() || "Fully reconstructed into editable Rebuild blocks, colors, and responsive sections.",
		heroCta: layoutType === "commerce" ? "Shop Featured" : "Get Started",
		sections: [{
			heading: layoutType === "institution" ? "Departments & Programs" : layoutType === "commerce" ? "Featured Collections & Deals" : "Core Features & Offerings",
			summary: "Generated from your uploaded reference layout and structured sections.",
			items: layoutType === "institution" ? [
				"Computer Engineering",
				"AI & Data Science",
				"Admissions & Placements"
			] : layoutType === "commerce" ? [
				"Featured Bestsellers",
				"Curated Categories",
				"Cart & Fast Checkout"
			] : [
				"Modular Layout",
				"Responsive Grid",
				"Clean Typography"
			]
		}, {
			heading: layoutType === "institution" ? "Announcements & Campus Life" : "Highlights & Next Steps",
			summary: "Click any heading, paragraph, or card inside Website Studio to edit.",
			items: [
				"Structured Overview",
				"Interactive Sections",
				"Customizable Footer"
			]
		}],
		colors: {
			background: "#EEF1F6",
			surface: "#FFFFFF",
			primary: /^#[0-9a-fA-F]{6}$/.test(input.primaryColor || "") ? input.primaryColor : "#202636",
			accent: /^#[0-9a-fA-F]{6}$/.test(input.accentColor || "") ? input.accentColor : "#6D28D9",
			text: "#202636"
		},
		fonts: ["Inter"],
		detectedLayout: layoutType,
		warnings: ["Constructed via reference capture workflow. Customize copy and insert authorized imagery in Website Studio."]
	};
	const resolvedVision = resolveServerAIConfig();
	const visionKey = input.geminiApiKey || resolvedVision.config?.apiKey;
	if (visionKey && input.screenshotBase64 && input.screenshotMimeType && /^image\/(png|jpeg|webp)$/i.test(input.screenshotMimeType) && input.screenshotBase64.length < 45e5) try {
		const ai = createGeminiClient(visionKey, 2e4);
		const { result: parsed } = await executeAIWithModelFallback({
			provider: "gemini",
			apiKey: visionKey,
			modelName: input.geminiModel || resolvedVision.config?.modelName || "gemini-3.5-flash-lite",
			fallbackModels: resolvedVision.config?.fallbackModels,
			timeoutMs: 2e4
		}, "/api/analyze-reference:vision", async (model) => {
			return parseSafeJsonResponse((await ai.models.generateContent({
				model,
				contents: [{ inlineData: {
					mimeType: input.screenshotMimeType,
					data: input.screenshotBase64
				} }, { text: `Analyze the layout structure, visual hierarchy, and color mood of this website screenshot. Do NOT copy trademarked brand names or proprietary slogans; generate original inspired section headings instead. Output JSON: {"title":"...","heroHeading":"...","heroSubheading":"...","navLinks":["..."],"sections":[{"heading":"...","summary":"...","items":["...","...","..."]}]}` }],
				config: {
					responseMimeType: "application/json",
					temperature: .25
				}
			})).text || "{}");
		});
		if (parsed.heroHeading) analysis.heroHeading = parsed.heroHeading;
		if (parsed.heroSubheading) analysis.heroSubheading = parsed.heroSubheading;
		if (Array.isArray(parsed.navLinks) && parsed.navLinks.length > 0) analysis.navLinks = parsed.navLinks.slice(0, 6).map((label, i) => ({
			label,
			url: `#section-${i + 1}`
		}));
		if (Array.isArray(parsed.sections) && parsed.sections.length > 0) analysis.sections = parsed.sections.slice(0, 3);
		if (parsed.title && !input.title) analysis.title = parsed.title;
	} catch {}
	const { html, css } = buildEditableDesignFromAnalysis(analysis);
	return {
		success: true,
		status: "captured",
		message: "Reconstructed editable website from your visual reference.",
		analysis,
		html,
		css,
		suggestedTitle: cleanTitle
	};
}
//#endregion
//#region server/aiWebsiteService.ts
const VALID_SECTION_TYPES = /* @__PURE__ */ new Set([
	"Navbar",
	"Hero",
	"About",
	"Services",
	"Features",
	"Portfolio",
	"Testimonials",
	"Pricing",
	"FAQ",
	"Cards",
	"Image",
	"CallToAction",
	"Contact",
	"Footer"
]);
const VALID_3D_OBJECTS = /* @__PURE__ */ new Set([
	"cube",
	"sphere",
	"gem",
	"torus",
	"particles",
	"card"
]);
const VALID_MOTION_EFFECTS = /* @__PURE__ */ new Set([
	"mouse-follow",
	"float",
	"spin",
	"scroll-trigger",
	"pulse"
]);
const SECTION_SCHEMA_ITEM = {
	type: "object",
	properties: {
		type: {
			type: "string",
			enum: Array.from(VALID_SECTION_TYPES)
		},
		id: { type: "string" },
		heading: { type: "string" },
		subheading: { type: "string" },
		content: { type: "string" },
		buttonLabel: { type: "string" },
		buttonUrl: { type: "string" },
		secondaryButtonLabel: { type: "string" },
		secondaryButtonUrl: { type: "string" },
		highlighted: { type: "boolean" },
		is3D: { type: "boolean" },
		object3D: {
			type: "string",
			enum: [
				"cube",
				"sphere",
				"gem",
				"torus",
				"particles",
				"card"
			]
		},
		motionEffect: {
			type: "string",
			enum: [
				"mouse-follow",
				"float",
				"spin",
				"scroll-trigger",
				"pulse"
			]
		},
		materialStyle: {
			type: "string",
			enum: [
				"hologram",
				"glass",
				"neon",
				"wireframe",
				"minimal"
			]
		},
		navLinks: {
			type: "array",
			items: {
				type: "object",
				properties: {
					label: { type: "string" },
					url: { type: "string" }
				},
				required: ["label", "url"]
			}
		},
		cards: {
			type: "array",
			items: {
				type: "object",
				properties: {
					title: { type: "string" },
					description: { type: "string" },
					tag: { type: "string" },
					price: { type: "string" },
					features: {
						type: "array",
						items: { type: "string" }
					},
					linkText: { type: "string" },
					linkUrl: { type: "string" },
					authorRole: { type: "string" }
				},
				required: ["title", "description"]
			}
		},
		imageAlt: { type: "string" },
		contactEmail: { type: "string" },
		contactNote: { type: "string" }
	},
	required: ["type"]
};
const GENERATE_WEBSITE_SCHEMA = {
	type: "object",
	properties: {
		title: { type: "string" },
		type: {
			type: "string",
			enum: [
				"portfolio",
				"business",
				"landing",
				"blog"
			]
		},
		theme: {
			type: "string",
			enum: [
				"light",
				"dark",
				"minimal"
			]
		},
		is3D: { type: "boolean" },
		scenePreset: {
			type: "string",
			enum: [
				"holographic-agency",
				"web3-cyber",
				"minimal-sculpture"
			]
		},
		primary3DObject: {
			type: "string",
			enum: [
				"cube",
				"sphere",
				"gem",
				"torus",
				"particles"
			]
		},
		websitePlan: {
			type: "object",
			properties: {
				purpose: { type: "string" },
				targetAudience: { type: "string" },
				navigation: {
					type: "array",
					items: {
						type: "object",
						properties: {
							label: { type: "string" },
							url: { type: "string" }
						},
						required: ["label", "url"]
					}
				},
				contentHierarchy: {
					type: "array",
					items: { type: "string" }
				},
				visualDirection: { type: "string" },
				responsiveBehavior: { type: "string" }
			},
			required: [
				"purpose",
				"targetAudience",
				"contentHierarchy",
				"visualDirection"
			]
		},
		colors: {
			type: "object",
			properties: {
				primary: { type: "string" },
				secondary: { type: "string" },
				accent: { type: "string" },
				background: { type: "string" },
				surface: { type: "string" },
				text: { type: "string" },
				textMuted: { type: "string" },
				border: { type: "string" }
			},
			required: [
				"primary",
				"accent",
				"background",
				"surface",
				"text",
				"textMuted",
				"border"
			]
		},
		typography: {
			type: "object",
			properties: {
				fontFamily: { type: "string" },
				headingFont: { type: "string" },
				baseFontSize: { type: "string" },
				headingWeight: { type: "string" }
			},
			required: ["fontFamily"]
		},
		pages: {
			type: "array",
			items: {
				type: "object",
				properties: {
					id: { type: "string" },
					name: { type: "string" },
					slug: { type: "string" },
					isHome: { type: "boolean" },
					sections: {
						type: "array",
						items: SECTION_SCHEMA_ITEM
					}
				},
				required: [
					"id",
					"name",
					"slug",
					"sections"
				]
			}
		},
		sections: {
			type: "array",
			items: SECTION_SCHEMA_ITEM
		}
	},
	required: [
		"title",
		"type",
		"theme",
		"colors",
		"typography",
		"sections",
		"websitePlan"
	]
};
const DESIGN_SYSTEM_PATCH_SCHEMA = {
	type: "object",
	properties: {
		presetId: { type: "string" },
		presetName: { type: "string" },
		colors: {
			type: "object",
			properties: {
				primary: { type: "string" },
				secondary: { type: "string" },
				accent: { type: "string" },
				background: { type: "string" },
				surface: { type: "string" },
				text: { type: "string" },
				textMuted: { type: "string" },
				border: { type: "string" }
			}
		},
		typography: {
			type: "object",
			properties: {
				headingFont: { type: "string" },
				bodyFont: { type: "string" },
				baseFontSize: { type: "string" },
				h1Size: { type: "string" },
				h2Size: { type: "string" },
				headingWeight: { type: "string" }
			}
		},
		shape: {
			type: "object",
			properties: {
				borderRadius: { type: "string" },
				cardRadius: { type: "string" },
				buttonRadius: { type: "string" }
			}
		}
	}
};
const EDIT_WEBSITE_SCHEMA = {
	type: "object",
	properties: {
		summary: { type: "string" },
		editType: {
			type: "string",
			enum: [
				"element_replace",
				"insert_sections",
				"design_system_update",
				"alternatives"
			]
		},
		updatedHtml: { type: "string" },
		insertedSections: {
			type: "array",
			items: SECTION_SCHEMA_ITEM
		},
		designSystemPatch: DESIGN_SYSTEM_PATCH_SCHEMA,
		alternatives: {
			type: "array",
			items: {
				type: "object",
				properties: {
					id: { type: "string" },
					label: { type: "string" },
					description: { type: "string" },
					updatedHtml: { type: "string" },
					insertedSections: {
						type: "array",
						items: SECTION_SCHEMA_ITEM
					},
					designSystemPatch: DESIGN_SYSTEM_PATCH_SCHEMA
				},
				required: [
					"id",
					"label",
					"description"
				]
			}
		}
	},
	required: ["summary", "editType"]
};
const SYSTEM_INSTRUCTION = `You are a principal web product architect and senior UI/UX designer generating complete, structured multi-page JSON specifications for Rebuild, a browser-based website studio.
Rules:
1. Output strictly valid JSON conforming to the requested schema. No markdown fences or scripts.
2. Tailor sections intelligently to the user's domain and purpose (e.g., Portfolio uses Hero, Portfolio, About, Testimonials, Contact; SaaS uses Navbar, Hero, Features, Pricing, FAQ, CTA, Footer; Restaurant includes Hero/story, Menu Highlights via Services/Cards, About, Contact/Hours). Never dump unrelated boilerplate sections.
3. Author authentic, crisp, concrete copy suited to the niche. Never use clichés like "synergy", "revolutionary", "unleash", or "cutting-edge", and avoid "Lorem ipsum".
4. Choose accessible high-contrast hex colors matching the requested theme/design style/active design system.
5. Support responsive layout hierarchies cleanly without relying on fixed oversized widths or generic gradients.
6. Set is3D to true only when spatial/3D visuals are explicitly requested or fit naturally (e.g., tech/creative flagship).`;
function mapCategoryToLegacyType(category, explicit) {
	if (explicit) return explicit;
	switch (category) {
		case "portfolio":
		case "personal-brand": return "portfolio";
		case "blog": return "blog";
		case "landing":
		case "saas":
		case "event": return "landing";
		default: return "business";
	}
}
function sanitizeHtmlFragment(html) {
	if (typeof html !== "string") return void 0;
	let cleaned = html.trim();
	cleaned = cleaned.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
	cleaned = cleaned.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
	cleaned = cleaned.replace(/javascript\s*:/gi, "#");
	return cleaned;
}
function normalizeSection(raw, idx) {
	if (!raw || typeof raw !== "object") return null;
	const candidateType = String(raw.type || "");
	return {
		type: VALID_SECTION_TYPES.has(candidateType) ? candidateType : "Features",
		id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : `section-${idx + 1}`,
		heading: typeof raw.heading === "string" ? raw.heading.trim() : void 0,
		subheading: typeof raw.subheading === "string" ? raw.subheading.trim() : void 0,
		content: typeof raw.content === "string" ? raw.content.trim() : void 0,
		buttonLabel: typeof raw.buttonLabel === "string" ? raw.buttonLabel.trim() : void 0,
		buttonUrl: typeof raw.buttonUrl === "string" ? raw.buttonUrl.trim() : void 0,
		secondaryButtonLabel: typeof raw.secondaryButtonLabel === "string" ? raw.secondaryButtonLabel.trim() : void 0,
		secondaryButtonUrl: typeof raw.secondaryButtonUrl === "string" ? raw.secondaryButtonUrl.trim() : void 0,
		highlighted: typeof raw.highlighted === "boolean" ? raw.highlighted : void 0,
		is3D: Boolean(raw.is3D),
		object3D: raw.object3D && VALID_3D_OBJECTS.has(raw.object3D) ? raw.object3D : void 0,
		motionEffect: raw.motionEffect && VALID_MOTION_EFFECTS.has(raw.motionEffect) ? raw.motionEffect : void 0,
		materialStyle: raw.materialStyle,
		navLinks: Array.isArray(raw.navLinks) ? raw.navLinks.filter((l) => l && typeof l.label === "string" && typeof l.url === "string").slice(0, 8) : void 0,
		cards: Array.isArray(raw.cards) ? raw.cards.filter((c) => c && typeof c.title === "string" && typeof c.description === "string").slice(0, 9) : void 0,
		imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl.trim() : void 0,
		imageAlt: typeof raw.imageAlt === "string" ? raw.imageAlt.trim() : void 0,
		contactEmail: typeof raw.contactEmail === "string" ? raw.contactEmail.trim() : void 0,
		contactNote: typeof raw.contactNote === "string" ? raw.contactNote.trim() : void 0
	};
}
function validateAndNormalizeWebsiteSpec(raw, req) {
	if (!raw || typeof raw !== "object") throw new Error("AI returned an invalid object structure.");
	const normalizedSections = Array.isArray(raw.sections) ? raw.sections.map((s, i) => normalizeSection(s, i)).filter(Boolean) : [];
	if (normalizedSections.length === 0) throw new Error("Generated website contains no valid sections.");
	const normalizedPages = Array.isArray(raw.pages) && raw.pages.length > 0 ? raw.pages.slice(0, 6).map((p, i) => {
		const secs = Array.isArray(p?.sections) ? p.sections.map((s, j) => normalizeSection(s, j)).filter(Boolean) : [];
		const pageName = typeof p?.name === "string" && p.name.trim() ? p.name.trim() : i === 0 ? "Home" : `Page ${i + 1}`;
		const slug = typeof p?.slug === "string" && p.slug.trim() ? p.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-") : i === 0 ? "index" : pageName.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
		return {
			id: typeof p?.id === "string" && p.id.trim() ? p.id.trim() : `page-${i + 1}`,
			name: pageName,
			slug,
			isHome: i === 0 || Boolean(p?.isHome),
			sections: secs.length > 0 ? secs : normalizedSections
		};
	}) : [{
		id: "page-home",
		name: "Home",
		slug: "index",
		isHome: true,
		sections: normalizedSections
	}];
	const activeDs = req.activeDesignSystem;
	const fallbackTheme = req.theme || (req.designStyle === "luxury" || req.designStyle === "technology" ? "dark" : "light");
	const colors = {
		primary: activeDs?.colors.primary || raw.colors?.primary || "#7047FF",
		secondary: activeDs?.colors.secondary || raw.colors?.secondary || "#202236",
		accent: activeDs?.colors.accent || raw.colors?.accent || "#20B8CF",
		background: activeDs?.colors.background || raw.colors?.background || (fallbackTheme === "dark" ? "#0E101B" : "#FFFFFF"),
		surface: activeDs?.colors.surface || raw.colors?.surface || (fallbackTheme === "dark" ? "#171A2B" : "#F7F7FC"),
		text: activeDs?.colors.text || raw.colors?.text || (fallbackTheme === "dark" ? "#F5F5FC" : "#202236"),
		textMuted: activeDs?.colors.textMuted || raw.colors?.textMuted || (fallbackTheme === "dark" ? "#A5AAC0" : "#60657A"),
		border: activeDs?.colors.border || raw.colors?.border || (fallbackTheme === "dark" ? "#2D314A" : "#DFE1EB")
	};
	const fontBody = req.typographyPreference?.trim() || activeDs?.typography.bodyFont || raw.typography?.fontFamily || "'Inter', system-ui, sans-serif";
	const fontHeading = req.typographyPreference?.trim() || activeDs?.typography.headingFont || raw.typography?.headingFont || fontBody;
	const defaultHierarchy = normalizedPages[0].sections.map((s) => s.type);
	return {
		title: typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : "Generated Website",
		type: mapCategoryToLegacyType(req.category, raw.type || req.type),
		category: req.category,
		designStyle: req.designStyle,
		responsivePreference: req.responsivePreference || "mobile-first",
		theme: [
			"light",
			"dark",
			"minimal"
		].includes(raw.theme) ? raw.theme : fallbackTheme,
		colors,
		typography: {
			fontFamily: fontBody,
			headingFont: fontHeading,
			baseFontSize: activeDs?.typography.baseFontSize || raw.typography?.baseFontSize || "16px",
			headingWeight: activeDs?.typography.headingWeight || raw.typography?.headingWeight || "700"
		},
		shape: {
			borderRadius: activeDs?.shape.borderRadius || "10px",
			cardRadius: activeDs?.shape.cardRadius || "14px",
			buttonRadius: activeDs?.shape.buttonRadius || "10px"
		},
		websitePlan: {
			purpose: raw.websitePlan?.purpose || `Structured ${req.category || "website"} tailored to: ${req.prompt.slice(0, 120)}`,
			targetAudience: raw.websitePlan?.targetAudience || "Primary prospective visitors and customers",
			navigation: Array.isArray(raw.websitePlan?.navigation) ? raw.websitePlan.navigation : normalizedPages.map((p, idx) => ({
				label: p.name,
				url: idx === 0 ? "#top" : `${p.slug}.html`
			})),
			contentHierarchy: Array.isArray(raw.websitePlan?.contentHierarchy) && raw.websitePlan.contentHierarchy.length > 0 ? raw.websitePlan.contentHierarchy : defaultHierarchy,
			visualDirection: raw.websitePlan?.visualDirection || `${req.designStyle || "modern"} layout system with accessible contrast and clear typographic hierarchy`,
			responsiveBehavior: raw.websitePlan?.responsiveBehavior || "Fluid grid containers stacking cleanly at tablet (<=992px) and mobile (<=480px) breakpoints."
		},
		pages: normalizedPages,
		sections: normalizedPages[0].sections,
		is3D: Boolean(raw.is3D),
		scenePreset: raw.scenePreset,
		primary3DObject: raw.primary3DObject
	};
}
function buildFriendlyGeminiError(err, modelName) {
	const errStr = String(err?.message || err);
	if (errStr.includes("API_KEY_INVALID") || errStr.includes("invalid API key")) return {
		code: "INVALID_API_KEY",
		message: "The configured GEMINI_API_KEY was rejected. Verify your API key in .env."
	};
	if (errStr.includes("503") || errStr.includes("high demand") || errStr.includes("UNAVAILABLE")) return {
		code: "HIGH_DEMAND",
		message: `Gemini model "${modelName}" is experiencing temporary high demand. Please retry in a few moments.`
	};
	if (errStr.includes("429") || errStr.includes("quota") || errStr.includes("RESOURCE_EXHAUSTED")) return {
		code: "QUOTA_EXHAUSTED",
		message: "Gemini API quota limit reached. Please wait a moment before trying again."
	};
	if (errStr.includes("model not found") || errStr.includes("404")) return {
		code: "MODEL_NOT_FOUND",
		message: `Gemini model "${modelName}" was not found or is unavailable for your key.`
	};
	return {
		code: "GENERATION_ERROR",
		message: errStr || "AI service returned an unexpected error."
	};
}
async function generateStructuredWebsite(req, config) {
	const ai = createGeminiClient(config.apiKey, config.timeoutMs);
	let referenceSummary = "";
	if (req.referenceUrl?.trim()) {
		const urlResult = await importWebsiteFromUrl(req.referenceUrl.trim(), {
			geminiApiKey: config.apiKey,
			geminiModel: config.modelName
		});
		if (urlResult.success && urlResult.analysis) {
			const a = urlResult.analysis;
			referenceSummary = `\nReference Site Inspiration (${a.hostname}): Title="${a.title}", DetectedLayout=${a.detectedLayout}, Palette=[primary:${a.colors.primary}, accent:${a.colors.accent}, bg:${a.colors.background}], Hero="${a.heroHeading}", Sections=${a.sections.map((s) => s.heading).slice(0, 6).join(", ")}. Extract inspiration cleanly without copying proprietary text verbatim.`;
		}
	}
	const pagesLine = req.requestedPages && req.requestedPages.length > 0 ? `Generate multi-page specs for these exact pages in pages[]: ${req.requestedPages.join(", ")} (with each page having its own tailored Navbar, main content sections, and Footer). Always include Home first.` : `Decide whether a focused single page ("Home") or a 2-3 page site ("Home", "About", "Contact") best fits the request, populating pages[] accordingly.`;
	const dsConstraints = req.activeDesignSystem ? `\nACTIVE PROJECT DESIGN SYSTEM TOKENS (YOU MUST MATCH THESE):\n- Primary Color: ${req.activeDesignSystem.colors.primary}\n- Accent Color: ${req.activeDesignSystem.colors.accent}\n- Background: ${req.activeDesignSystem.colors.background}\n- Surface: ${req.activeDesignSystem.colors.surface}\n- Text: ${req.activeDesignSystem.colors.text}\n- Border: ${req.activeDesignSystem.colors.border}\n- Heading Font: ${req.activeDesignSystem.typography.headingFont}\n- Body Font: ${req.activeDesignSystem.typography.bodyFont}` : "";
	const textPrompt = `Generate a complete website plan and structured component specification.
User Prompt: ${req.prompt}
Category Hint: ${req.category || "infer from prompt"}
Design Style Hint: ${req.designStyle || "modern"}
Color Preference: ${req.colorPreference || "harmonized high-contrast palette"}
Typography Preference: ${req.typographyPreference || "modern web pairing"}
Responsive Strategy: ${req.responsivePreference || "mobile-first"}
${pagesLine}${dsConstraints}${referenceSummary}`;
	const parts = [{ text: textPrompt }];
	if (req.referenceImageBase64 && req.referenceImageMimeType) parts.push({ inlineData: {
		mimeType: req.referenceImageMimeType,
		data: req.referenceImageBase64
	} });
	const { result } = await executeAIWithModelFallback(config, "/api/generate-website", async (model) => {
		return validateAndNormalizeWebsiteSpec(parseSafeJsonResponse((await ai.models.generateContent({
			model,
			contents: parts.length === 1 ? textPrompt : [{
				role: "user",
				parts
			}],
			config: {
				systemInstruction: SYSTEM_INSTRUCTION,
				responseMimeType: "application/json",
				responseSchema: GENERATE_WEBSITE_SCHEMA,
				temperature: .35
			}
		})).text || ""), req);
	});
	return result;
}
async function generateWebsiteEditProposal(req, config) {
	const ai = createGeminiClient(config.apiKey, config.timeoutMs);
	const dsInfo = req.activeDesignSystem ? `Active Design System ("${req.activeDesignSystem.presetName}"): primary=${req.activeDesignSystem.colors.primary}, accent=${req.activeDesignSystem.colors.accent}, bg=${req.activeDesignSystem.colors.background}, surface=${req.activeDesignSystem.colors.surface}, text=${req.activeDesignSystem.colors.text}, headingFont=${req.activeDesignSystem.typography.headingFont}, bodyFont=${req.activeDesignSystem.typography.bodyFont}, borderRadius=${req.activeDesignSystem.shape.borderRadius}.` : "Default Electric Violet design system.";
	const editInstruction = `You are Rebuild's AI Editing Assistant inside Website Studio.
Editing Mode: ${req.mode === "element" ? "SELECTED_ELEMENT_ONLY" : "WHOLE_WEBSITE"}
Generate 3 Alternatives Requested: ${Boolean(req.generateAlternatives)}
User Request: "${req.instruction}"
${dsInfo}
Current Pages: ${(req.pageNames || ["Home"]).join(", ")}
${req.currentSectionsSummary ? `Page Structure: ${req.currentSectionsSummary}` : ""}
${req.mode === "element" ? `Selected Component (<${req.selectedTag || "div"}> "${req.selectedName || "Element"}") HTML:\n${(req.selectedHtml || "").slice(0, 4500)}` : `Current Canvas Snippet:\n${(req.currentHtmlSnippet || "").slice(0, 4500)}`}

Return JSON strictly conforming to schema:
- When modifying a selected HTML element/section (and NOT generating 3 alternatives), set editType="element_replace" and provide clean semantic responsive HTML in updatedHtml using inline/token-friendly styles referencing var(--vf-primary, ...), var(--vf-surface, ...), var(--vf-text, ...), var(--vf-font-heading, ...). NO <script>, NO event attributes.
- When user asks for 3 alternatives (or generateAlternatives=true): set editType="alternatives" and populate alternatives[] with 3 genuinely distinct, high-craft options. In SELECTED_ELEMENT_ONLY mode, each alternative should include updatedHtml. In WHOLE_WEBSITE mode, each alternative MUST include designSystemPatch WITH explicit hex values in designSystemPatch.colors (primary, accent, background, surface, text, textMuted, border) plus matching presetId when applicable, and/or insertedSections (never updatedHtml alone in WHOLE_WEBSITE mode).
- When adding a new section (like "Add a pricing section"), set editType="insert_sections" and provide 1-2 structured SectionSpec entries in insertedSections[] aligned with activeDesignSystem.
- When user requests a visual theme / palette / typography shift (like "Change to dark luxury theme" or "Improve typography"), set editType="design_system_update" and populate designSystemPatch INCLUDING explicit designSystemPatch.colors hex codes AND presetId (if matching one of electric-violet, midnight-studio, clean-editorial, modern-business, soft-minimal, neo-brutalist, luxury-black, fresh-creative, tech-cyan) so content/structure stays intact!`;
	const { result: parsed } = await executeAIWithModelFallback(config, "/api/edit-website", async (model) => {
		return parseSafeJsonResponse((await ai.models.generateContent({
			model,
			contents: editInstruction,
			config: {
				systemInstruction: "You output strictly valid JSON website edit proposals for a visual editor. Never output JavaScript, scripts, markdown code fences, or destructive full-site wipes when a targeted edit is asked.",
				responseMimeType: "application/json",
				responseSchema: EDIT_WEBSITE_SCHEMA,
				temperature: .4
			}
		})).text || "");
	});
	const editType = parsed.editType;
	if (editType !== "element_replace" && editType !== "insert_sections" && editType !== "design_system_update" && editType !== "alternatives") throw new Error("Unsupported AI edit proposal type returned.");
	const sanitizedAlts = Array.isArray(parsed.alternatives) ? parsed.alternatives.slice(0, 3).map((alt, idx) => ({
		id: String(alt?.id || `alt-${idx + 1}`),
		label: String(alt?.label || `Option ${idx + 1}`),
		description: String(alt?.description || "Proposed alternative variation"),
		updatedHtml: sanitizeHtmlFragment(alt?.updatedHtml),
		insertedSections: Array.isArray(alt?.insertedSections) ? alt.insertedSections.map((s, j) => normalizeSection(s, j)).filter(Boolean) : void 0,
		designSystemPatch: alt?.designSystemPatch && typeof alt.designSystemPatch === "object" ? alt.designSystemPatch : void 0
	})) : void 0;
	const insertedSections = Array.isArray(parsed.insertedSections) ? parsed.insertedSections.map((s, i) => normalizeSection(s, i)).filter(Boolean) : void 0;
	const cleanResult = {
		success: true,
		summary: String(parsed.summary || "Proposed visual update ready for preview."),
		editType,
		updatedHtml: sanitizeHtmlFragment(parsed.updatedHtml),
		insertedSections,
		designSystemPatch: parsed.designSystemPatch,
		alternatives: sanitizedAlts
	};
	if (cleanResult.editType === "element_replace" && !cleanResult.updatedHtml) throw new Error("AI element replacement returned no HTML content.");
	if (cleanResult.editType === "insert_sections" && (!cleanResult.insertedSections || cleanResult.insertedSections.length === 0)) throw new Error("AI section insertion proposal returned no valid sections.");
	return cleanResult;
}
//#endregion
//#region server/webapp/webappCompiler.ts
let cachedVendorBundleJs = null;
let cachedLucideExports = null;
const LUCIDE_ICON_REPLACEMENTS = {
	HomeIcon: "Home",
	UserIcon: "User",
	UsersIcon: "Users",
	CheckCircle: "CheckCircle2",
	AlertCircle: "CircleAlert",
	XCircle: "CircleX",
	HelpCircle: "CircleHelp",
	PlusCircle: "CirclePlus",
	MinusCircle: "CircleMinus",
	InfoIcon: "Info",
	SearchIcon: "Search",
	SettingsIcon: "Settings",
	Edit: "Pencil",
	Edit2: "Pencil",
	Edit3: "SquarePen",
	Trash: "Trash2",
	BarChart: "BarChart3",
	BarChart2: "BarChart3",
	LineChart: "TrendingUp",
	PieChart: "PieChart",
	MailIcon: "Mail",
	LockIcon: "Lock",
	CalendarIcon: "Calendar",
	Dashboard: "LayoutDashboard",
	Close: "X",
	MenuIcon: "Menu",
	Spinner: "Loader2",
	Loader: "Loader2"
};
async function getSupportedLucideExports() {
	if (cachedLucideExports) return cachedLucideExports;
	const mod = await import("lucide-react");
	const names = /* @__PURE__ */ new Set();
	for (const [key, val] of Object.entries(mod)) if (!key.startsWith("__") && key !== "default" && (typeof val === "function" || typeof val === "object")) names.add(key);
	cachedLucideExports = names;
	return names;
}
async function ensureVendorRuntimeBundle() {
	if (cachedVendorBundleJs) return cachedVendorBundleJs;
	const entryPath = path$1.join(os.tmpdir(), `rebuild_webapp_vendor_entry_${process.pid}.mjs`);
	fs.writeFileSync(entryPath, `
import * as React from 'react';
import * as ReactDOMClient from 'react-dom/client';
import * as LucideReact from 'lucide-react';
window.__REBUILD_VENDOR__ = {
  react: React,
  'react/jsx-runtime': {
    Fragment: React.Fragment,
    jsx: React.createElement,
    jsxs: React.createElement,
  },
  'react-dom/client': ReactDOMClient,
  'lucide-react': LucideReact,
};
`, "utf-8");
	try {
		const { rolldown } = await import("rolldown");
		const bundle = await rolldown({
			input: entryPath,
			platform: "browser",
			cwd: process.cwd(),
			resolve: {
				modules: [path$1.resolve(process.cwd(), "node_modules"), "node_modules"],
				mainFields: [
					"module",
					"browser",
					"main"
				],
				conditionNames: [
					"import",
					"browser",
					"default"
				]
			},
			onLog(level, log, defaultHandler) {
				if (log.code === "MODULE_LEVEL_DIRECTIVE") return;
				defaultHandler(level, log);
			}
		});
		try {
			const { output } = await bundle.generate({
				format: "iife",
				codeSplitting: false,
				minify: true
			});
			cachedVendorBundleJs = output[0]?.code || "";
			return cachedVendorBundleJs;
		} finally {
			await bundle.close();
		}
	} finally {
		fs.rmSync(entryPath, { force: true });
	}
}
function normalizePath(p) {
	return p.replace(/\\/g, "/").replace(/^\.\//, "");
}
const SUPPORTED_VENDOR_PACKAGES = /* @__PURE__ */ new Set([
	"react",
	"react/jsx-runtime",
	"react-dom/client",
	"lucide-react"
]);
function resolveRelativeFileInProject(fromPath, specifier, knownFiles) {
	const baseParts = fromPath.split("/");
	baseParts.pop();
	for (const part of specifier.split("/")) {
		if (part === "." || part === "") continue;
		if (part === "..") baseParts.pop();
		else baseParts.push(part);
	}
	const joined = baseParts.join("/");
	const candidates = [
		joined,
		`${joined}.tsx`,
		`${joined}.ts`,
		`${joined}.jsx`,
		`${joined}.js`,
		`${joined}/index.tsx`,
		`${joined}/index.ts`,
		`${joined}/index.jsx`,
		`${joined}/index.js`
	];
	for (const c of candidates) if (knownFiles.has(c)) return c;
	return null;
}
function validateFileImports(ts, filePath, sourceText, knownFiles, lucideExports) {
	const issues = [];
	const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.ES2020, true);
	ts.forEachChild(sourceFile, (node) => {
		if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) return;
		const spec = node.moduleSpecifier.text;
		const pos = sourceFile.getLineAndCharacterOfPosition(node.moduleSpecifier.getStart(sourceFile));
		const line = pos.line + 1;
		const column = pos.character + 1;
		if (spec.endsWith(".css")) {
			if (spec.startsWith(".")) {
				if (!resolveRelativeFileInProject(filePath, spec, knownFiles)) issues.push({
					file: filePath,
					line,
					column,
					message: `Stylesheet "${spec}" was not found in project files.`
				});
			}
			return;
		}
		if (spec.startsWith(".")) {
			if (!resolveRelativeFileInProject(filePath, spec, knownFiles)) issues.push({
				file: filePath,
				line,
				column,
				message: `Cannot resolve relative import "${spec}" from "${filePath}". Check filename and case sensitivity.`
			});
			return;
		}
		if (spec.startsWith("lucide-react/")) {
			issues.push({
				file: filePath,
				line,
				column,
				message: `Do not import internal path "${spec}". Use public entry point "lucide-react" with documented named icon imports.`
			});
			return;
		}
		if (!SUPPORTED_VENDOR_PACKAGES.has(spec)) {
			issues.push({
				file: filePath,
				line,
				column,
				message: `Unsupported external module "${spec}". Browser preview runtime supports "react", "react-dom/client", "lucide-react", and local "./src/*" files.`
			});
			return;
		}
		if (spec === "lucide-react" && node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings)) for (const el of node.importClause.namedBindings.elements) {
			if (el.isTypeOnly) continue;
			const origName = (el.propertyName || el.name).text;
			if (!lucideExports.has(origName)) {
				const suggested = LUCIDE_ICON_REPLACEMENTS[origName];
				const elPos = sourceFile.getLineAndCharacterOfPosition(el.getStart(sourceFile));
				issues.push({
					file: filePath,
					line: elPos.line + 1,
					column: elPos.character + 1,
					message: suggested ? `Icon "${origName}" is not exported by "lucide-react". Replace with "${suggested}".` : `Icon "${origName}" does not exist in "lucide-react". Replace it with a valid documented Lucide icon.`
				});
			}
		}
	});
	return issues;
}
async function compileWebAppToPreview(options) {
	const diagnostics = [];
	const compiledModules = {};
	let cssBundle = "";
	let ts;
	try {
		const tsMod = await import("typescript");
		ts = tsMod.default || tsMod;
	} catch {
		return {
			success: false,
			diagnostics: [{
				file: "compiler",
				line: 1,
				column: 1,
				message: "TypeScript compiler package is unavailable in this runtime."
			}]
		};
	}
	const safeFiles = Array.isArray(options.files) ? options.files : [];
	const knownFiles = new Set(safeFiles.map((f) => normalizePath(f.path)));
	const lucideExports = await getSupportedLucideExports();
	for (const file of safeFiles) {
		const norm = normalizePath(file.path);
		if (norm.endsWith(".css")) {
			cssBundle += `\n/* ${norm} */\n${file.content}\n`;
			continue;
		}
		if (norm.endsWith(".ts") || norm.endsWith(".tsx") || norm.endsWith(".js") || norm.endsWith(".jsx")) {
			const importDiagnostics = validateFileImports(ts, norm, file.content, knownFiles, lucideExports);
			if (importDiagnostics.length > 0) diagnostics.push(...importDiagnostics);
			const res = ts.transpileModule(file.content, {
				fileName: norm,
				reportDiagnostics: true,
				compilerOptions: {
					target: ts.ScriptTarget.ES2020,
					module: ts.ModuleKind.CommonJS,
					jsx: ts.JsxEmit.React,
					esModuleInterop: true,
					allowJs: true
				}
			});
			if (res.diagnostics && res.diagnostics.length > 0) for (const diag of res.diagnostics) {
				const pos = diag.file && diag.start !== void 0 ? diag.file.getLineAndCharacterOfPosition(diag.start) : {
					line: 0,
					character: 0
				};
				diagnostics.push({
					file: norm,
					line: pos.line + 1,
					column: pos.character + 1,
					message: ts.flattenDiagnosticMessageText(diag.messageText, " ")
				});
			}
			compiledModules[norm] = res.outputText;
		}
	}
	if (diagnostics.length > 0) return {
		success: false,
		diagnostics
	};
	const vendorJs = await ensureVendorRuntimeBundle();
	const safeModulesJson = JSON.stringify(compiledModules).replace(/<\//g, "<\\/");
	const safeSession = JSON.stringify(options.sessionHeader || "");
	const safeProjectId = JSON.stringify(options.projectId || "default");
	return {
		success: true,
		previewHtml: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${options.title.replace(/[<>&]/g, "")}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #ffffff; color: #18181b; min-height: 100vh; }
    button { cursor: pointer; font-family: inherit; }
    input, select, textarea { font-family: inherit; }
    ${cssBundle}
  </style>
</head>
<body>
  <div id="root"></div>
  <div id="__rebuild_runtime_err__" style="display:none;margin:16px;padding:16px;border-radius:10px;border:1px solid #fecdd3;background:#fff1f2;color:#9f1239;font-family:monospace;font-size:12px;white-space:pre-wrap;"></div>
  <script>${vendorJs}<\/script>
  <script>
    (function () {
      window.__REBUILD_PROJECT_ID__ = ${safeProjectId};
      window.__REBUILD_SESSION_ID__ = ${safeSession};
      var modules = ${safeModulesJson};
      var cache = {};

      function showErr(msg) {
        var box = document.getElementById('__rebuild_runtime_err__');
        if (box) {
          box.style.display = 'block';
          box.textContent = 'Runtime Error: ' + msg;
        }
        try { window.parent.postMessage({ type: 'rebuild-webapp-error', message: String(msg) }, '*'); } catch (e) {}
      }

      window.addEventListener('error', function (e) {
        showErr(e.message || 'Uncaught script error');
      });

      function resolvePath(basePath, req) {
        if (!req.startsWith('.')) return req;
        var baseParts = basePath.split('/');
        baseParts.pop();
        var relParts = req.split('/');
        for (var i = 0; i < relParts.length; i++) {
          if (relParts[i] === '.') continue;
          if (relParts[i] === '..') baseParts.pop();
          else baseParts.push(relParts[i]);
        }
        var joined = baseParts.join('/');
        var candidates = [joined, joined + '.tsx', joined + '.ts', joined + '.jsx', joined + '.js', joined + '/index.tsx', joined + '/index.ts'];
        for (var j = 0; j < candidates.length; j++) {
          if (Object.prototype.hasOwnProperty.call(modules, candidates[j])) return candidates[j];
        }
        return joined;
      }

      function reqFn(fromPath) {
        return function (id) {
          if (id.endsWith('.css')) return {};
          if (window.__REBUILD_VENDOR__ && window.__REBUILD_VENDOR__[id]) {
            return window.__REBUILD_VENDOR__[id];
          }
          var resolved = resolvePath(fromPath, id);
          if (cache[resolved]) return cache[resolved].exports;
          var code = modules[resolved];
          if (!code) {
            throw new Error('Cannot resolve module "' + id + '" from "' + fromPath + '"');
          }
          var mod = { exports: {} };
          cache[resolved] = mod;
          var fn = new Function('require', 'module', 'exports', 'React', code);
          fn(reqFn(resolved), mod, mod.exports, window.__REBUILD_VENDOR__.react);
          return mod.exports;
        };
      }

      try {
        var React = window.__REBUILD_VENDOR__.react;
        var ReactDOM = window.__REBUILD_VENDOR__['react-dom/client'];
        var entry = Object.prototype.hasOwnProperty.call(modules, 'src/App.tsx')
          ? 'src/App.tsx'
          : Object.prototype.hasOwnProperty.call(modules, 'src/App.jsx')
          ? 'src/App.jsx'
          : Object.keys(modules)[0];
        if (!entry) throw new Error('No runnable entry module found (expected src/App.tsx).');
        var appMod = reqFn('root')(entry.startsWith('src/') ? './' + entry : entry);
        var AppComp = appMod.default || appMod.App;
        if (!AppComp) throw new Error('src/App.tsx must export a default React component.');
        ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(AppComp));
        try { window.parent.postMessage({ type: 'rebuild-webapp-ready' }, '*'); } catch (e) {}
      } catch (err) {
        showErr(err && err.stack ? err.stack : String(err));
      }
    })();
  <\/script>
</body>
</html>`,
		diagnostics: []
	};
}
//#endregion
//#region server/aiAppService.ts
const WEBAPP_SCHEMA = {
	type: "object",
	properties: {
		title: { type: "string" },
		slug: { type: "string" },
		description: { type: "string" },
		architectureSummary: { type: "string" },
		routes: {
			type: "array",
			items: {
				type: "object",
				properties: {
					id: { type: "string" },
					path: { type: "string" },
					title: { type: "string" },
					componentName: { type: "string" },
					filePath: { type: "string" },
					requiresAuth: { type: "boolean" },
					description: { type: "string" }
				},
				required: [
					"id",
					"path",
					"title",
					"componentName",
					"filePath"
				]
			}
		},
		files: {
			type: "array",
			items: {
				type: "object",
				properties: {
					path: { type: "string" },
					language: {
						type: "string",
						enum: [
							"tsx",
							"ts",
							"css",
							"json",
							"html",
							"sql",
							"md"
						]
					},
					content: { type: "string" }
				},
				required: [
					"path",
					"language",
					"content"
				]
			}
		},
		backendBlueprint: {
			type: "object",
			properties: {
				databaseNeeded: { type: "boolean" },
				authRequired: { type: "boolean" },
				tables: {
					type: "array",
					items: {
						type: "object",
						properties: {
							name: { type: "string" },
							description: { type: "string" },
							accessPolicy: {
								type: "string",
								enum: [
									"public_read",
									"authenticated",
									"owner_only",
									"admin_only"
								]
							},
							columns: {
								type: "array",
								items: {
									type: "object",
									properties: {
										name: { type: "string" },
										type: {
											type: "string",
											enum: [
												"text",
												"number",
												"boolean",
												"email",
												"timestamp",
												"json",
												"relation"
											]
										},
										required: { type: "boolean" }
									},
									required: ["name", "type"]
								}
							},
							seedRows: {
								type: "array",
								items: { type: "object" }
							}
						},
						required: [
							"name",
							"accessPolicy",
							"columns"
						]
					}
				},
				endpoints: {
					type: "array",
					items: {
						type: "object",
						properties: {
							method: {
								type: "string",
								enum: [
									"GET",
									"POST",
									"PUT",
									"PATCH",
									"DELETE"
								]
							},
							path: { type: "string" },
							description: { type: "string" },
							handlerType: {
								type: "string",
								enum: [
									"table_list",
									"table_create",
									"table_update",
									"table_delete",
									"custom_json"
								]
							},
							tableName: { type: "string" },
							requireAuth: { type: "boolean" }
						},
						required: [
							"method",
							"path",
							"description",
							"handlerType"
						]
					}
				}
			},
			required: [
				"databaseNeeded",
				"authRequired",
				"tables",
				"endpoints"
			]
		}
	},
	required: [
		"title",
		"slug",
		"description",
		"architectureSummary",
		"routes",
		"files",
		"backendBlueprint"
	]
};
const REBUILD_CLIENT_HELPER = `// Auto-generated Rebuild Backend Client helper
export function getBackendHeaders(): Record<string, string> {
  const sid = (window as any).__REBUILD_SESSION_ID__ || localStorage.getItem('vf_workspace_session_id') || '';
  const token = localStorage.getItem('rebuild_app_auth_token') || '';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sid) headers['X-VF-Session'] = sid;
  if (token) headers['Authorization'] = 'Bearer ' + token;
  return headers;
}

export function getProjectId(): string {
  return (window as any).__REBUILD_PROJECT_ID__ || 'default';
}

export async function callAppApi<T = any>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  const res = await fetch('/api/backend/invoke/' + encodeURIComponent(getProjectId()) + cleanPath, {
    method,
    headers: getBackendHeaders(),
    body: body !== undefined && method !== 'GET' ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || 'Request failed');
  }
  return data as T;
}

export async function registerAppUser(email: string, password: string, fullName: string) {
  const res = await fetch('/api/backend/auth/register', {
    method: 'POST',
    headers: getBackendHeaders(),
    body: JSON.stringify({ projectId: getProjectId(), email, password, fullName }),
  });
  const data = await res.json();
  if (!res.ok || data.success === false) throw new Error(data.error || 'Signup failed');
  if (data.token) localStorage.setItem('rebuild_app_auth_token', data.token);
  return data;
}

export async function loginAppUser(email: string, password: string) {
  const res = await fetch('/api/backend/auth/login', {
    method: 'POST',
    headers: getBackendHeaders(),
    body: JSON.stringify({ projectId: getProjectId(), email, password }),
  });
  const data = await res.json();
  if (!res.ok || data.success === false) throw new Error(data.error || 'Login failed');
  if (data.token) localStorage.setItem('rebuild_app_auth_token', data.token);
  return data;
}
`;
const BASE_APP_CSS = `/* Rebuild Generated Web Application Styles */
:root {
  --app-bg: #f8fafc;
  --app-surface: #ffffff;
  --app-border: #e2e8f0;
  --app-text: #0f172a;
  --app-muted: #64748b;
  --app-accent: #7047ff;
  --app-accent-soft: rgba(112, 71, 255, 0.1);
}
body {
  background: var(--app-bg);
  color: var(--app-text);
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.app-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 240px 1fr;
}
@media (max-width: 768px) {
  .app-shell {
    grid-template-columns: 1fr;
  }
}
.app-sidebar {
  background: var(--app-surface);
  border-right: 1px solid var(--app-border);
  padding: 20px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.app-nav-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 12px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--app-muted);
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  transition: background-color 140ms, color 140ms;
}
.app-nav-btn:hover {
  background: #f1f5f9;
  color: var(--app-text);
}
.app-nav-btn.active {
  background: var(--app-accent-soft);
  color: var(--app-accent);
  font-weight: 600;
}
.app-main {
  padding: 28px;
  max-width: 1180px;
  width: 100%;
}
.app-card {
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 12px;
  padding: 20px;
}
.app-btn-primary {
  background: var(--app-accent);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 9px 16px;
  font-size: 13px;
  font-weight: 600;
}
.app-btn-secondary {
  background: #ffffff;
  color: var(--app-text);
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 500;
}
.app-input {
  width: 100%;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  background: #ffffff;
  color: var(--app-text);
}
.app-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.app-table th, .app-table td {
  padding: 10px 12px;
  text-align: left;
  border-bottom: 1px solid var(--app-border);
}
.app-table th {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--app-muted);
}
`;
async function generateFullStackWebApp(req, config) {
	const ai = createGeminiClient(config.apiKey, config.timeoutMs);
	const systemInstruction = `You are Rebuild AI, a principal React + TypeScript full-stack software architect.
You generate complete, clean, working React 19 + TypeScript web applications that execute directly inside Rebuild's browser compiler (which resolves ONLY "react", "react-dom/client", "lucide-react", and relative imports inside "./src/...").
STRICT COMPILER RULES:
1. NEVER import external packages other than "react", "lucide-react", or relative paths inside "./src/...". Always import Lucide icons from public entry "lucide-react" (never internal "lucide-react/dist/..."), using documented names like LayoutDashboard, Plus, Search, Trash2, CheckCircle2, CircleAlert, ShieldCheck, Layers, Users, Settings, RefreshCw, Pencil.
2. ALWAYS include "src/App.tsx" (default export React component), "src/lib/rebuildClient.ts", "src/styles/app.css", and one page file per route under "src/pages/*.tsx".
3. NEVER use Tailwind classes unless backed by rules in "src/styles/app.css"; write clean inline styles and/or semantic classes defined in "src/styles/app.css" (.app-shell, .app-sidebar, .app-nav-btn, .app-main, .app-card, .app-btn-primary, .app-btn-secondary, .app-input, .app-table, plus any extra classes you add to src/styles/app.css).
4. Every page MUST have real interactivity: React.useState, filtering/search, form creation/editing/deleting, live stats, and calls to callAppApi('GET', ...) / callAppApi('POST', ...) from "../lib/rebuildClient" synced with local stateful fallback so UI never hangs if backend isn't seeded yet!
5. Populate backendBlueprint with realistic relational tables, seedRows (3-5 sample rows per table), and REST endpoints matching every callAppApi() call in the pages.
6. Ensure every TypeScript type annotation is valid TS (never leave undeclared variables or broken imports).`;
	const userPrompt = `Build a complete, editable full-stack React + TypeScript web application.
Prompt: "${req.prompt}"
${req.projectName ? `Project Name: "${req.projectName}"` : ""}
${req.designStyle ? `Design Direction: "${req.designStyle}"` : ""}
${req.requestedPages?.length ? `Required Screens / Routes: ${req.requestedPages.join(", ")}` : "Choose 3-5 core application routes appropriate for this app."}
${req.requestedFeatures?.length ? `Key Features: ${req.requestedFeatures.join(", ")}` : ""}
Database Required: ${req.databaseNeeded !== false ? "Yes — design realistic tables and seedRows in backendBlueprint" : "Minimal"}
Authentication Required: ${req.authNeeded ? "Yes — include a functional Sign In / Sign Up view using loginAppUser/registerAppUser from ../lib/rebuildClient plus protected views" : "Optional user switcher/profile"}

Output strict JSON matching the schema. Make the UI crisp, spacious, well-typed, and genuinely interactive.`;
	const { result: raw } = await executeAIWithModelFallback(config, "/api/generate-webapp", async (model) => {
		return parseSafeJsonResponse((await ai.models.generateContent({
			model,
			contents: userPrompt,
			config: {
				systemInstruction,
				responseMimeType: "application/json",
				responseSchema: WEBAPP_SCHEMA,
				temperature: .3
			}
		})).text || "");
	});
	const safeTitle = (raw.title || req.projectName || "Rebuild App").trim();
	const safeSlug = (raw.slug || safeTitle).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "rebuild-app";
	const normalizedFiles = Array.isArray(raw.files) ? raw.files.filter((f) => f?.path && typeof f.content === "string").map((f) => ({
		path: f.path.replace(/^\.\//, ""),
		language: f.language || "tsx",
		content: f.content
	})) : [];
	if (!normalizedFiles.some((f) => f.path === "src/lib/rebuildClient.ts")) normalizedFiles.push({
		path: "src/lib/rebuildClient.ts",
		language: "ts",
		content: REBUILD_CLIENT_HELPER
	});
	const existingCss = normalizedFiles.find((f) => f.path === "src/styles/app.css");
	if (!existingCss) normalizedFiles.push({
		path: "src/styles/app.css",
		language: "css",
		content: BASE_APP_CSS
	});
	else if (!existingCss.content.includes(".app-shell")) existingCss.content = `${BASE_APP_CSS}\n${existingCss.content}`;
	if (!normalizedFiles.some((f) => f.path === "src/App.tsx")) throw new Error("Generated web app was missing required entry file src/App.tsx.");
	const safeRoutes = Array.isArray(raw.routes) && raw.routes.length > 0 ? raw.routes : [{
		id: "home",
		path: "/",
		title: "Overview",
		componentName: "App",
		filePath: "src/App.tsx"
	}];
	const safeBlueprint = raw.backendBlueprint || {
		databaseNeeded: Boolean(req.databaseNeeded),
		authRequired: Boolean(req.authNeeded),
		tables: [],
		endpoints: []
	};
	return {
		title: safeTitle,
		slug: safeSlug,
		description: raw.description || req.prompt.slice(0, 140),
		architectureSummary: raw.architectureSummary || "Multi-route React + TypeScript application",
		designSystem: req.activeDesignSystem,
		routes: safeRoutes,
		files: normalizedFiles,
		backendBlueprint: safeBlueprint
	};
}
const ASSIST_SCHEMA = {
	type: "object",
	properties: {
		summary: { type: "string" },
		diagnosticAnalysis: {
			type: "object",
			properties: {
				affectedFile: { type: "string" },
				likelyCause: { type: "string" },
				suggestedFix: { type: "string" }
			},
			required: [
				"affectedFile",
				"likelyCause",
				"suggestedFix"
			]
		},
		updatedRoutes: WEBAPP_SCHEMA.properties.routes,
		updatedFiles: {
			type: "array",
			items: {
				type: "object",
				properties: {
					path: { type: "string" },
					language: {
						type: "string",
						enum: [
							"tsx",
							"ts",
							"css",
							"json",
							"html",
							"sql",
							"md"
						]
					},
					content: { type: "string" }
				},
				required: [
					"path",
					"language",
					"content"
				]
			}
		},
		generatedHtml: { type: "string" },
		seoMeta: {
			type: "object",
			properties: {
				title: { type: "string" },
				description: { type: "string" },
				keywords: {
					type: "array",
					items: { type: "string" }
				},
				ogTitle: { type: "string" }
			}
		},
		backendBlueprint: WEBAPP_SCHEMA.properties.backendBlueprint
	},
	required: ["summary"]
};
function mergeWebAppFiles(baseFiles, patchFiles) {
	const map = /* @__PURE__ */ new Map();
	for (const f of baseFiles) map.set(f.path.replace(/^\.\//, ""), f);
	for (const pf of patchFiles) {
		if (!pf?.path || typeof pf.content !== "string" || !pf.content.trim()) continue;
		const norm = pf.path.replace(/^\.\//, "");
		map.set(norm, {
			...pf,
			path: norm
		});
	}
	return Array.from(map.values());
}
async function runUnifiedAIAssist(req, config) {
	const ai = createGeminiClient(config.apiKey, config.timeoutMs);
	const filesSummary = (req.files || []).slice(0, 10).map((f) => `--- FILE: ${f.path} ---\n${f.content.slice(0, 6e3)}`).join("\n\n");
	const prompt = `Capability: ${req.capability}
Project: ${req.projectName || "Rebuild Project"}
Instruction: "${req.instruction}"
${req.activeFilePath ? `Focused File: ${req.activeFilePath}` : ""}
${req.activeRoutePath ? `Focused Route: ${req.activeRoutePath}` : ""}
${req.routesSummary ? `Existing Routes:\n${req.routesSummary}` : ""}
${req.selectedComponentSummary ? `Selected Component Context:\n${req.selectedComponentSummary}` : ""}
${req.diagnosticsText ? `Actual Compiler/Runtime Errors Detected:\n${req.diagnosticsText}` : ""}
${req.existingSchemaSummary ? `Existing Backend Schema:\n${req.existingSchemaSummary}` : ""}
${filesSummary ? `Current Codebase:\n${filesSummary}` : ""}

STRICT RULES:
- For webapp_edit or webapp_debug:
  1. Return complete updated file contents in updatedFiles[] ONLY for the file(s) that actually need edits (prefer minimal targeted edits over rewriting untouched files).
  2. Use ONLY imports from "react", "lucide-react" (public entry point, never "lucide-react/dist/..."), or relative paths inside "./src/...".
  3. If creating a new page or route, also populate updatedRoutes[] with the complete updated routes array (keeping existing routes intact).
  4. When capability is webapp_debug, populate diagnosticAnalysis { affectedFile, likelyCause, suggestedFix } explaining the root error clearly.
- For backend_schema: populate backendBlueprint.tables[] and backendBlueprint.endpoints[] cleanly.
- For website_content: return clean, self-contained semantic HTML (with inline styling referencing CSS tokens) in generatedHtml (NO <script> tags).
- For website_seo: populate seoMeta with compelling SEO metadata.`;
	const { result: parsed, modelUsed } = await executeAIWithModelFallback(config, `/api/ai-assist:${req.capability}`, async (model) => {
		return parseSafeJsonResponse((await ai.models.generateContent({
			model,
			contents: prompt,
			config: {
				systemInstruction: "You are Rebuild Unified AI Assistant. Return valid JSON matching the schema without markdown code fences. Never claim changes succeeded unless valid code is included in updatedFiles.",
				responseMimeType: "application/json",
				responseSchema: ASSIST_SCHEMA,
				temperature: .25
			}
		})).text || "");
	});
	const dedupMap = /* @__PURE__ */ new Map();
	if (Array.isArray(parsed.updatedFiles)) {
		for (const f of parsed.updatedFiles) if (f?.path && typeof f.content === "string" && f.content.trim().length > 0) {
			const norm = f.path.replace(/^\.\//, "");
			dedupMap.set(norm, {
				...f,
				path: norm
			});
		}
	}
	const updatedFiles = dedupMap.size > 0 ? Array.from(dedupMap.values()) : void 0;
	let validationPassed;
	let remainingDiagnostics;
	if ((req.capability === "webapp_edit" || req.capability === "webapp_debug") && updatedFiles && updatedFiles.length > 0) {
		const mergedCandidate = mergeWebAppFiles(req.files || [], updatedFiles);
		const compileCheck = await compileWebAppToPreview({
			title: req.projectName || "Rebuild App",
			projectId: req.projectId || "default",
			files: mergedCandidate
		});
		validationPassed = compileCheck.success;
		remainingDiagnostics = compileCheck.diagnostics;
	}
	return {
		success: true,
		summary: parsed.summary || "AI proposal generated.",
		modelUsed,
		updatedFiles,
		updatedRoutes: Array.isArray(parsed.updatedRoutes) ? parsed.updatedRoutes : void 0,
		validationPassed,
		remainingDiagnostics,
		diagnosticAnalysis: parsed.diagnosticAnalysis,
		backendBlueprint: parsed.backendBlueprint,
		generatedHtml: parsed.generatedHtml,
		seoMeta: parsed.seoMeta
	};
}
//#endregion
//#region server/aiMobileService.ts
function parseProviderJson(text) {
	const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
	return JSON.parse(cleaned || "{}");
}
const VALID_MOBILE_TYPES = /* @__PURE__ */ new Set([
	"Heading",
	"Text",
	"Button",
	"Image",
	"Card",
	"Input",
	"List",
	"Badge",
	"Navigation",
	"Divider"
]);
const MOBILE_ELEMENT_SCHEMA = {
	type: Type.OBJECT,
	properties: {
		id: { type: Type.STRING },
		type: { type: Type.STRING },
		name: { type: Type.STRING },
		properties: {
			type: Type.OBJECT,
			properties: {
				content: { type: Type.STRING },
				title: { type: Type.STRING },
				description: { type: Type.STRING },
				label: { type: Type.STRING },
				placeholder: { type: Type.STRING },
				variant: { type: Type.STRING },
				targetScreenName: { type: Type.STRING }
			}
		}
	},
	required: ["type", "name"]
};
const MOBILE_SCREEN_SCHEMA = {
	type: Type.OBJECT,
	properties: {
		id: { type: Type.STRING },
		name: { type: Type.STRING },
		backgroundColor: { type: Type.STRING },
		elements: {
			type: Type.ARRAY,
			items: MOBILE_ELEMENT_SCHEMA
		}
	},
	required: ["name", "elements"]
};
const MOBILE_APP_SCHEMA = {
	type: Type.OBJECT,
	properties: {
		title: { type: Type.STRING },
		description: { type: Type.STRING },
		navigationPattern: { type: Type.STRING },
		screens: {
			type: Type.ARRAY,
			items: MOBILE_SCREEN_SCHEMA
		}
	},
	required: ["title", "screens"]
};
function normalizeMobileElements(raw, screenIdx) {
	return (Array.isArray(raw) ? raw : []).slice(0, 12).map((el, elIdx) => {
		const rawType = String(el?.type || "Card");
		const type = VALID_MOBILE_TYPES.has(rawType) ? rawType : "Card";
		const props = el?.properties && typeof el.properties === "object" ? el.properties : {};
		const cleanProps = {};
		for (const k of [
			"content",
			"title",
			"description",
			"label",
			"placeholder",
			"variant"
		]) if (typeof props[k] === "string" && props[k].trim()) cleanProps[k] = props[k].trim();
		if (type === "Heading" && !cleanProps.content) cleanProps.content = String(el?.name || "Overview");
		if (type === "Text" && !cleanProps.content) cleanProps.content = "Editable mobile copy.";
		if (type === "Button" && !cleanProps.label) cleanProps.label = String(el?.name || "Continue");
		if (type === "Navigation" && !cleanProps.label) cleanProps.label = "Rebuild Mobile";
		if (type === "Card") {
			if (!cleanProps.title) cleanProps.title = String(el?.name || "Summary Card");
			if (!cleanProps.description) cleanProps.description = "Tap or edit this mobile card.";
		}
		return {
			id: `mob-${screenIdx + 1}-${elIdx + 1}-${Math.random().toString(36).slice(2, 6)}`,
			type,
			name: String(el?.name || type),
			properties: cleanProps,
			styles: type === "Heading" ? {
				fontSize: "22px",
				fontWeight: "700",
				margin: "12px 16px 4px",
				color: "#18181B"
			} : type === "Navigation" ? {
				backgroundColor: "#FFFFFF",
				padding: "12px 16px",
				borderBottom: "1px solid #E4E4E7"
			} : { margin: "8px 16px" }
		};
	});
}
function normalizeMobileScreens(rawScreens) {
	const normalized = (Array.isArray(rawScreens) ? rawScreens.slice(0, 6) : []).map((sc, idx) => ({
		id: `screen-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`,
		name: String(sc?.name || (idx === 0 ? "Home" : `Screen ${idx + 1}`)).trim(),
		width: 390,
		height: 844,
		backgroundColor: /^#[0-9a-fA-F]{6}$/.test(String(sc?.backgroundColor || "")) ? String(sc.backgroundColor) : "#F8FAFC",
		elements: normalizeMobileElements(sc?.elements || [], idx)
	}));
	if (normalized.length === 0) return [{
		id: "screen-1",
		name: "Home",
		width: 390,
		height: 844,
		backgroundColor: "#F8FAFC",
		elements: normalizeMobileElements([
			{
				type: "Navigation",
				name: "Header",
				properties: { label: "Home" }
			},
			{
				type: "Heading",
				name: "Title",
				properties: { content: "Welcome" }
			},
			{
				type: "Card",
				name: "Overview",
				properties: {
					title: "Quick Start",
					description: "Ready to customize."
				}
			}
		], 0)
	}];
	return normalized;
}
async function generateMobileAppWithGemini(req, config) {
	const ai = createGeminiClient(config.apiKey, config.timeoutMs);
	const promptText = `Design a multi-screen React Native / Expo mobile application for:
Prompt: "${req.prompt}"
App Name Hint: "${req.appName || "Infer clean app name"}"
Navigation Pattern: "${req.navigationPattern || "bottom-tabs"}"

Return 2 to 4 clean screens (e.g. Home, Explore/Records, Details, Profile).
Allowed element types ONLY: Navigation, Heading, Text, Card, Button, Input, List, Badge, Image, Divider.
Every screen should start with a Navigation bar and include structured interactive elements with authentic domain copy.`;
	const { result } = await executeAIWithModelFallback(config, "/api/generate-mobile", async (model) => {
		const parsed = parseProviderJson((await ai.models.generateContent({
			model,
			contents: promptText,
			config: {
				systemInstruction: "You are a senior mobile product architect designing structured Expo mobile app screens in JSON.",
				responseMimeType: "application/json",
				responseSchema: MOBILE_APP_SCHEMA,
				temperature: .35
			}
		})).text || "");
		const screens = normalizeMobileScreens(Array.isArray(parsed.screens) ? parsed.screens : []);
		const navPattern = parsed.navigationPattern === "stack" ? "stack" : "bottom-tabs";
		return {
			title: String(parsed.title || req.appName || "Rebuild Mobile App").trim(),
			description: String(parsed.description || req.prompt).trim(),
			navigationPattern: navPattern,
			screens
		};
	});
	return result;
}
async function editMobileScreenWithGemini(req, config) {
	const ai = createGeminiClient(config.apiKey, config.timeoutMs);
	const existingNames = (req.screens || []).map((s) => s.name).join(", ") || "Home";
	const promptText = `App: ${req.appName || "Mobile App"}
Existing Screens: ${existingNames}
Active Screen: ${req.activeScreenName || "Home"}
User Request: "${req.instruction}"

Generate ONE complete mobile screen (either a new screen or updated screen matching the request).
Allowed element types ONLY: Navigation, Heading, Text, Card, Button, Input, List, Badge, Image, Divider.`;
	const { result } = await executeAIWithModelFallback(config, "/api/ai/execute:edit_mobile_screen", async (model) => {
		const screens = normalizeMobileScreens([parseProviderJson((await ai.models.generateContent({
			model,
			contents: promptText,
			config: {
				systemInstruction: "Return strictly valid JSON for a single mobile screen in Rebuild Mobile Expo Studio.",
				responseMimeType: "application/json",
				responseSchema: MOBILE_SCREEN_SCHEMA,
				temperature: .35
			}
		})).text || "")]);
		return {
			summary: `Generated mobile screen "${screens[0].name}" with ${screens[0].elements.length} components.`,
			screen: screens[0]
		};
	});
	return result;
}
//#endregion
//#region server/aiOrchestrator.ts
/**
* Centralized AI Orchestration Service.
* Every AI workflow routes through this orchestrator -> configured provider adapter (Gemini)
* -> schema & compiler validation -> normalized response for the unified project editor.
*/
async function executeUnifiedAI(req, config) {
	const action = req.action;
	if (action === "generate_website") {
		const webReq = req.websiteRequest;
		const prompt = webReq?.prompt?.trim() || req.instruction?.trim() || "";
		if (!prompt) throw new Error("EMPTY_PROMPT: Describe the website to generate.");
		return {
			success: true,
			action,
			spec: await generateStructuredWebsite({
				...webReq || {
					type: "business",
					theme: "light",
					prompt
				},
				prompt
			}, config)
		};
	}
	if (action === "generate_webapp") {
		const appReq = req.webappRequest;
		const prompt = appReq?.prompt?.trim() || req.instruction?.trim() || "";
		if (!prompt) throw new Error("EMPTY_PROMPT: Describe the web application to generate.");
		return {
			success: true,
			action,
			spec: await generateFullStackWebApp({
				...appReq || { prompt },
				prompt
			}, config)
		};
	}
	if (action === "generate_mobile") {
		const mobReq = req.mobileRequest;
		const prompt = mobReq?.prompt?.trim() || req.instruction?.trim() || "";
		if (!prompt) throw new Error("EMPTY_PROMPT: Describe the mobile application to generate.");
		return {
			success: true,
			action,
			spec: await generateMobileAppWithGemini({
				...mobReq || { prompt },
				prompt
			}, config)
		};
	}
	if (action === "edit_mobile_screen") {
		const mobEdit = req.mobileEditRequest;
		const instruction = mobEdit?.instruction?.trim() || req.instruction?.trim() || "";
		if (!instruction) throw new Error("EMPTY_INSTRUCTION: Describe the mobile screen change.");
		return {
			success: true,
			action,
			...await editMobileScreenWithGemini({
				...mobEdit || { instruction },
				instruction
			}, config)
		};
	}
	if ((action === "edit_element" || action === "redesign_website" || action === "generate_section" || action === "generate_page" || action === "generate_form" || action === "generate_component") && req.editRequest) {
		const instr = req.editRequest.instruction?.trim() || req.instruction?.trim() || "";
		if (!instr) throw new Error("EMPTY_INSTRUCTION: Enter an AI instruction.");
		const contextualInstr = action === "generate_page" ? `${instr} (Generate a complete structured section/page layout ready to insert as editable page content.)` : action === "generate_form" ? `${instr} (Generate a clean accessible responsive HTML form with labelled inputs and submit button.)` : instr;
		return {
			...await generateWebsiteEditProposal({
				...req.editRequest,
				instruction: contextualInstr
			}, config),
			action
		};
	}
	const baseAssist = req.assistRequest || {
		instruction: req.instruction || "",
		projectId: req.projectId,
		projectName: req.projectName
	};
	const instruction = baseAssist.instruction?.trim() || req.instruction?.trim() || "";
	if (!instruction) throw new Error("EMPTY_INSTRUCTION: Enter an AI instruction.");
	const capabilityMap = {
		generate_website: "website_content",
		generate_webapp: "webapp_edit",
		generate_mobile: "webapp_edit",
		edit_mobile_screen: "webapp_edit",
		generate_component: req.editRequest ? "website_content" : "webapp_edit",
		generate_page: "webapp_edit",
		generate_section: "website_content",
		write_content: "website_content",
		redesign_website: "website_content",
		edit_element: "website_content",
		edit_app_feature: "webapp_edit",
		generate_code: "webapp_edit",
		explain_code: "webapp_debug",
		debug_code: "webapp_debug",
		improve_responsive: baseAssist.files?.length ? "webapp_edit" : "website_content",
		generate_backend_schema: "backend_schema",
		generate_api: "backend_schema",
		generate_form: baseAssist.files?.length ? "webapp_edit" : "website_content",
		seo_assist: "website_seo"
	};
	const augmentedInstruction = action === "explain_code" ? `Explain the issue and provide a safe minimal fix only if needed: ${instruction}` : action === "generate_api" ? `Design REST API endpoints and matching backend tables: ${instruction}` : action === "improve_responsive" ? `Improve mobile, tablet, and desktop responsive layout without breaking structure: ${instruction}` : instruction;
	return {
		...await runUnifiedAIAssist({
			...baseAssist,
			capability: capabilityMap[action] || "webapp_edit",
			instruction: augmentedInstruction
		}, config),
		action
	};
}
//#endregion
//#region server/backend/backendStore.ts
const DATA_BASE_DIR = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ? os.tmpdir() : process.cwd();
const STORE_FILE_PATH = path$1.resolve(DATA_BASE_DIR, ".vf-server-backend-data.json");
const STORAGE_ROOT = path$1.resolve(DATA_BASE_DIR, ".vf-server-storage");
const ALLOWED_STORAGE_EXTENSIONS = /* @__PURE__ */ new Set([
	".png",
	".jpg",
	".jpeg",
	".webp",
	".gif",
	".svg",
	".pdf",
	".txt",
	".csv",
	".json",
	".md",
	".woff2"
]);
function uid(prefix) {
	return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
}
function hashBackendSessionKey(rawSessionId) {
	const clean = (rawSessionId || "").trim();
	if (!clean || clean.length < 12) throw new Error("UNAUTHORIZED_SESSION: Missing valid workspace X-VF-Session header.");
	return crypto.createHash("sha256").update(clean).digest("hex");
}
function readStore() {
	try {
		if (fs.existsSync(STORE_FILE_PATH)) {
			const raw = fs.readFileSync(STORE_FILE_PATH, "utf-8");
			const parsed = JSON.parse(raw);
			if (parsed && typeof parsed.sessions === "object") {
				if (!parsed.tokenSecret) parsed.tokenSecret = crypto.randomBytes(32).toString("hex");
				return parsed;
			}
		}
	} catch {}
	return {
		tokenSecret: crypto.randomBytes(32).toString("hex"),
		sessions: {}
	};
}
function writeStore(store) {
	fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(store, null, 2), { mode: 384 });
}
function defaultProjectBucket() {
	return {
		authConfig: {
			allowPublicSignup: true,
			requireEmailVerification: false,
			defaultRole: "user"
		},
		tables: [],
		recordsByTable: {},
		users: [],
		storageFiles: [],
		endpoints: [],
		emailLogs: [],
		envVars: []
	};
}
function sanitizeProjectId(projectId) {
	return (projectId || "default").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "default";
}
function getBucket(store, sessionHash, projectId) {
	const pid = sanitizeProjectId(projectId);
	if (!store.sessions[sessionHash]) store.sessions[sessionHash] = {};
	if (!store.sessions[sessionHash][pid]) store.sessions[sessionHash][pid] = defaultProjectBucket();
	return store.sessions[sessionHash][pid];
}
function maskSecret(val) {
	if (!val) return "";
	if (val.length <= 6) return "••••••";
	return `${val.slice(0, 3)}••••${val.slice(-2)}`;
}
function buildIntegrationStatuses(bucket) {
	const hasSmtp = Boolean(process.env.SMTP_HOST?.trim() || process.env.RESEND_API_KEY?.trim());
	const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
	const hasOAuth = Boolean(process.env.GOOGLE_CLIENT_ID?.trim() || process.env.GITHUB_CLIENT_ID?.trim());
	const hasSupabase = Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_ANON_KEY?.trim());
	return [
		{
			id: "database",
			name: "Built-in JSON Database Engine",
			mode: "built_in_active",
			summary: `${bucket.tables.length} active table(s) stored persistently on local Rebuild server.`,
			requiredEnvVars: []
		},
		{
			id: "auth",
			name: "Project Auth (scrypt + HMAC)",
			mode: "built_in_active",
			summary: `${bucket.users.length} registered user(s) with salted scrypt password hashing & signed tokens.`,
			requiredEnvVars: []
		},
		{
			id: "storage",
			name: "Server File Storage",
			mode: "built_in_active",
			summary: `${bucket.storageFiles.length} uploaded asset(s) persisted in isolated project storage.`,
			requiredEnvVars: []
		},
		{
			id: "email",
			name: "Transactional Email Delivery",
			mode: hasSmtp ? "configured" : "requires_env_setup",
			summary: hasSmtp ? "External email key detected; outgoing messages logged and dispatched." : "Verification & password reset emails record into Backend Email Logs locally. Configure SMTP_HOST or RESEND_API_KEY for live inbox delivery.",
			requiredEnvVars: ["RESEND_API_KEY", "SMTP_HOST"]
		},
		{
			id: "payments",
			name: "Payments (Stripe)",
			mode: hasStripe ? "configured" : "requires_env_setup",
			summary: hasStripe ? "Stripe secret key detected in server environment." : "Checkout templates supported. Add STRIPE_SECRET_KEY in server .env to enable live Stripe sessions.",
			requiredEnvVars: ["STRIPE_SECRET_KEY"]
		},
		{
			id: "oauth",
			name: "OAuth Social Sign-In",
			mode: hasOAuth ? "configured" : "requires_env_setup",
			summary: hasOAuth ? "OAuth provider client credentials found in server environment." : "Add GOOGLE_CLIENT_ID or GITHUB_CLIENT_ID in server .env to activate external OAuth callbacks.",
			requiredEnvVars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]
		},
		{
			id: "supabase",
			name: "External Supabase Bridge",
			mode: hasSupabase ? "configured" : "requires_env_setup",
			summary: hasSupabase ? "External Supabase URL & anon key detected." : "Using Rebuild local server store cleanly. Set SUPABASE_URL & SUPABASE_ANON_KEY in .env when migrating to Supabase.",
			requiredEnvVars: ["SUPABASE_URL", "SUPABASE_ANON_KEY"]
		}
	];
}
function toPublicState(projectId, bucket) {
	const users = bucket.users.map(({ passwordHash: _ph, passwordSalt: _ps, verificationToken: _vt, ...pub }) => pub);
	const storageFiles = bucket.storageFiles.map(({ diskRelativePath: _dp, ...pub }) => pub);
	const envVars = bucket.envVars.map((ev) => ({
		id: ev.id,
		key: ev.key,
		maskedValue: maskSecret(ev.value),
		scope: ev.scope,
		updatedAt: ev.updatedAt
	}));
	return {
		projectId: sanitizeProjectId(projectId),
		authConfig: bucket.authConfig,
		tables: bucket.tables,
		recordsByTable: bucket.recordsByTable,
		users,
		storageFiles,
		endpoints: bucket.endpoints,
		emailLogs: bucket.emailLogs,
		envVars,
		integrations: buildIntegrationStatuses(bucket)
	};
}
function getBackendStateForSession(rawSessionId, projectId) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	return toPublicState(projectId, getBucket(readStore(), sessionHash, projectId));
}
function normalizeIdentifier(raw, fallback) {
	return (raw || "").trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "") || fallback;
}
function createTableForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const tableName = normalizeIdentifier(input.name, "items");
	if (bucket.tables.some((t) => t.name === tableName)) throw new Error(`DUPLICATE_TABLE: Table "${tableName}" already exists.`);
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const columns = (input.columns && input.columns.length > 0 ? input.columns : [{
		name: "title",
		type: "text",
		required: true
	}]).map((c) => ({
		id: uid("col"),
		name: normalizeIdentifier(c.name, "field"),
		type: c.type || "text",
		required: Boolean(c.required),
		unique: Boolean(c.unique)
	}));
	const table = {
		id: uid("tbl"),
		name: tableName,
		description: input.description?.trim() || "",
		accessPolicy: input.accessPolicy || "authenticated",
		columns,
		createdAt: now,
		updatedAt: now
	};
	bucket.tables.push(table);
	bucket.recordsByTable[table.id] = [];
	const basePath = `/${table.name}`;
	if (!bucket.endpoints.some((e) => e.path === basePath && e.method === "GET")) bucket.endpoints.push({
		id: uid("ep"),
		method: "GET",
		path: basePath,
		description: `List records from ${table.name}`,
		handlerType: "table_list",
		tableId: table.id,
		requireAuth: table.accessPolicy !== "public_read",
		createdAt: now,
		updatedAt: now
	}, {
		id: uid("ep"),
		method: "POST",
		path: basePath,
		description: `Create a new record in ${table.name}`,
		handlerType: "table_create",
		tableId: table.id,
		requireAuth: table.accessPolicy !== "public_read",
		createdAt: now,
		updatedAt: now
	});
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function updateTableForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const table = bucket.tables.find((t) => t.id === input.tableId);
	if (!table) throw new Error("NOT_FOUND: Table not found.");
	if (input.name !== void 0) {
		const nextName = normalizeIdentifier(input.name, table.name);
		if (bucket.tables.some((t) => t.id !== table.id && t.name === nextName)) throw new Error(`DUPLICATE_TABLE: Table "${nextName}" already exists.`);
		table.name = nextName;
	}
	if (input.accessPolicy) table.accessPolicy = input.accessPolicy;
	if (input.addColumn) {
		const colName = normalizeIdentifier(input.addColumn.name, "column");
		if (table.columns.some((c) => c.name === colName)) throw new Error(`DUPLICATE_COLUMN: Column "${colName}" already exists.`);
		table.columns.push({
			id: uid("col"),
			name: colName,
			type: input.addColumn.type || "text",
			required: Boolean(input.addColumn.required)
		});
	}
	if (input.updateColumn) {
		const col = table.columns.find((c) => c.id === input.updateColumn.columnId);
		if (!col) throw new Error("NOT_FOUND: Column not found.");
		if (input.updateColumn.name !== void 0) col.name = normalizeIdentifier(input.updateColumn.name, col.name);
		if (input.updateColumn.type !== void 0) col.type = input.updateColumn.type;
		if (input.updateColumn.required !== void 0) col.required = input.updateColumn.required;
	}
	if (input.deleteColumnId) table.columns = table.columns.filter((c) => c.id !== input.deleteColumnId);
	table.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function deleteTableForSession(rawSessionId, projectId, tableId) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	bucket.tables = bucket.tables.filter((t) => t.id !== tableId);
	delete bucket.recordsByTable[tableId];
	bucket.endpoints = bucket.endpoints.filter((e) => e.tableId !== tableId);
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function validateAndCoerceRecord(table, rawData) {
	const out = {};
	for (const col of table.columns) {
		const rawVal = rawData[col.name];
		if (col.required && (rawVal === void 0 || rawVal === null || String(rawVal).trim() === "")) throw new Error(`VALIDATION_ERROR: Column "${col.name}" is required in "${table.name}".`);
		if (rawVal === void 0) continue;
		if (col.type === "number") {
			const n = Number(rawVal);
			if (Number.isNaN(n)) throw new Error(`VALIDATION_ERROR: "${col.name}" must be numeric.`);
			out[col.name] = n;
		} else if (col.type === "boolean") out[col.name] = rawVal === true || rawVal === "true" || rawVal === 1;
		else if (col.type === "json") {
			if (typeof rawVal === "string") try {
				out[col.name] = JSON.parse(rawVal);
			} catch {
				throw new Error(`VALIDATION_ERROR: "${col.name}" must be valid JSON.`);
			}
			else out[col.name] = rawVal;
		} else out[col.name] = String(rawVal);
	}
	return out;
}
function insertRecordForSession(rawSessionId, projectId, tableId, data, ownerUserId) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const table = bucket.tables.find((t) => t.id === tableId);
	if (!table) throw new Error("NOT_FOUND: Table not found.");
	const cleanData = validateAndCoerceRecord(table, data || {});
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const record = {
		id: uid("rec"),
		tableId: table.id,
		data: cleanData,
		ownerUserId,
		createdAt: now,
		updatedAt: now
	};
	if (!bucket.recordsByTable[table.id]) bucket.recordsByTable[table.id] = [];
	bucket.recordsByTable[table.id].unshift(record);
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function updateRecordForSession(rawSessionId, projectId, tableId, recordId, patch) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const table = bucket.tables.find((t) => t.id === tableId);
	if (!table) throw new Error("NOT_FOUND: Table not found.");
	const row = (bucket.recordsByTable[table.id] || []).find((r) => r.id === recordId);
	if (!row) throw new Error("NOT_FOUND: Record not found.");
	row.data = validateAndCoerceRecord(table, {
		...row.data,
		...patch
	});
	row.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function deleteRecordForSession(rawSessionId, projectId, tableId, recordId) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	bucket.recordsByTable[tableId] = (bucket.recordsByTable[tableId] || []).filter((r) => r.id !== recordId);
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function hashPassword(password, salt) {
	const useSalt = salt || crypto.randomBytes(16).toString("hex");
	return {
		hash: crypto.scryptSync(password, useSalt, 64).toString("hex"),
		salt: useSalt
	};
}
function issueAuthToken(secret, payload) {
	const header = Buffer.from(JSON.stringify({
		alg: "HS256",
		typ: "JWT"
	})).toString("base64url");
	const body = Buffer.from(JSON.stringify({
		...payload,
		iat: Math.floor(Date.now() / 1e3)
	})).toString("base64url");
	return `${header}.${body}.${crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url")}`;
}
function verifyAuthToken(secret, token) {
	try {
		const parts = token.split(".");
		if (parts.length !== 3) return null;
		const expected = crypto.createHmac("sha256", secret).update(`${parts[0]}.${parts[1]}`).digest("base64url");
		const a = Buffer.from(parts[2]);
		const b = Buffer.from(expected);
		if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
		return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8"));
	} catch {
		return null;
	}
}
function registerUserForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const email = (input.email || "").trim().toLowerCase();
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("VALIDATION_ERROR: Valid email address is required.");
	if (!input.password || input.password.length < 6) throw new Error("VALIDATION_ERROR: Password must be at least 6 characters.");
	if (bucket.users.some((u) => u.email === email)) throw new Error("CONFLICT: A user with that email already exists.");
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const { hash, salt } = hashPassword(input.password);
	const verificationToken = crypto.randomBytes(12).toString("hex");
	const role = input.role || bucket.authConfig.defaultRole;
	const newUser = {
		id: uid("usr"),
		email,
		fullName: input.fullName?.trim() || email.split("@")[0],
		role,
		emailVerified: !bucket.authConfig.requireEmailVerification,
		status: bucket.authConfig.requireEmailVerification ? "pending" : "active",
		createdAt: now,
		passwordHash: hash,
		passwordSalt: salt,
		verificationToken
	};
	bucket.users.unshift(newUser);
	bucket.emailLogs.unshift({
		id: uid("mail"),
		to: email,
		subject: "Verify your Rebuild App account",
		templateType: "verification",
		bodyPreview: `Verification code ready (${verificationToken.slice(0, 8)}…) for ${newUser.fullName}.`,
		deliveryMode: "local_log",
		createdAt: now
	});
	writeStore(store);
	const { passwordHash: _ph, passwordSalt: _ps, verificationToken: _vt, ...publicUser } = newUser;
	const token = issueAuthToken(store.tokenSecret, {
		userId: newUser.id,
		email: newUser.email,
		role: newUser.role,
		projectId: sanitizeProjectId(projectId)
	});
	return {
		state: toPublicState(projectId, bucket),
		user: publicUser,
		token
	};
}
function loginUserForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const email = (input.email || "").trim().toLowerCase();
	const user = bucket.users.find((u) => u.email === email);
	if (!user) throw new Error("AUTH_INVALID: Invalid email or password.");
	const attempt = hashPassword(input.password || "", user.passwordSalt);
	const hashA = Buffer.from(user.passwordHash, "hex");
	const hashB = Buffer.from(attempt.hash, "hex");
	if (hashA.length !== hashB.length || !crypto.timingSafeEqual(hashA, hashB)) throw new Error("AUTH_INVALID: Invalid email or password.");
	if (user.status === "disabled") throw new Error("AUTH_DISABLED: This user account is disabled.");
	user.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
	writeStore(store);
	const { passwordHash: _ph, passwordSalt: _ps, verificationToken: _vt, ...publicUser } = user;
	const token = issueAuthToken(store.tokenSecret, {
		userId: user.id,
		email: user.email,
		role: user.role,
		projectId: sanitizeProjectId(projectId)
	});
	return {
		state: toPublicState(projectId, bucket),
		user: publicUser,
		token
	};
}
function manageUserForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	if (input.action === "delete") {
		bucket.users = bucket.users.filter((u) => u.id !== input.userId);
		writeStore(store);
		return toPublicState(projectId, bucket);
	}
	const user = bucket.users.find((u) => u.id === input.userId);
	if (!user) throw new Error("NOT_FOUND: User not found.");
	const now = (/* @__PURE__ */ new Date()).toISOString();
	if (input.action === "verify_email") {
		user.emailVerified = true;
		if (user.status === "pending") user.status = "active";
	} else if (input.action === "reset_password") {
		if (!input.newPassword || input.newPassword.length < 6) throw new Error("VALIDATION_ERROR: New password must be at least 6 characters.");
		const { hash, salt } = hashPassword(input.newPassword);
		user.passwordHash = hash;
		user.passwordSalt = salt;
		bucket.emailLogs.unshift({
			id: uid("mail"),
			to: user.email,
			subject: "Your password was updated",
			templateType: "password_reset",
			bodyPreview: `Password reset confirmed for ${user.fullName}.`,
			deliveryMode: "local_log",
			createdAt: now
		});
	} else if (input.action === "set_role" && input.role) user.role = input.role;
	else if (input.action === "toggle_status") user.status = user.status === "disabled" ? "active" : "disabled";
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function updateAuthConfigForSession(rawSessionId, projectId, patch) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	bucket.authConfig = {
		...bucket.authConfig,
		...patch
	};
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function uploadStorageFileForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const baseName = path$1.basename((input.filename || "asset.bin").replace(/\0/g, ""));
	const ext = path$1.extname(baseName).toLowerCase();
	if (!ALLOWED_STORAGE_EXTENSIONS.has(ext)) throw new Error(`SECURITY_BLOCKED: File extension "${ext || "unknown"}" is not permitted in project storage.`);
	const rawB64 = (input.base64Content || "").replace(/^data:[^;]+;base64,/, "");
	const bytes = Buffer.from(rawB64, "base64");
	if (bytes.byteLength === 0 || bytes.byteLength > 52e5) throw new Error("VALIDATION_ERROR: File size must be between 1 byte and 5 MB.");
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const pid = sanitizeProjectId(projectId);
	const fileId = uid("file");
	const relPath = path$1.join(sessionHash.slice(0, 16), pid, `${fileId}_${baseName}`);
	const fullDest = path$1.resolve(STORAGE_ROOT, relPath);
	if (!fullDest.startsWith(STORAGE_ROOT)) throw new Error("SECURITY_BLOCKED: Illegal storage path.");
	fs.mkdirSync(path$1.dirname(fullDest), { recursive: true });
	fs.writeFileSync(fullDest, bytes);
	bucket.storageFiles.unshift({
		id: fileId,
		filename: baseName,
		mimeType: input.mimeType || "application/octet-stream",
		sizeBytes: bytes.byteLength,
		bucket: (input.bucketName || "uploads").replace(/[^a-zA-Z0-9_-]/g, ""),
		isPublic: input.isPublic !== false,
		createdAt: (/* @__PURE__ */ new Date()).toISOString(),
		diskRelativePath: relPath
	});
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function readStorageFileForSession(rawSessionId, projectId, fileId) {
	const store = readStore();
	let found;
	if (rawSessionId && rawSessionId.trim().length >= 12) found = getBucket(store, hashBackendSessionKey(rawSessionId), projectId).storageFiles.find((f) => f.id === fileId);
	if (!found) {
		const pid = sanitizeProjectId(projectId);
		for (const sess of Object.values(store.sessions)) {
			const match = sess[pid]?.storageFiles.find((f) => f.id === fileId && f.isPublic);
			if (match) {
				found = match;
				break;
			}
		}
	}
	if (!found) throw new Error("NOT_FOUND: Storage file not found or private.");
	const fullPath = path$1.resolve(STORAGE_ROOT, found.diskRelativePath);
	if (!fullPath.startsWith(STORAGE_ROOT) || !fs.existsSync(fullPath)) throw new Error("NOT_FOUND: File content missing on disk.");
	return {
		filename: found.filename,
		mimeType: found.mimeType,
		bytes: fs.readFileSync(fullPath)
	};
}
function manageStorageFileForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const idx = bucket.storageFiles.findIndex((f) => f.id === input.fileId);
	if (idx < 0) throw new Error("NOT_FOUND: File not found.");
	if (input.action === "toggle_public") bucket.storageFiles[idx].isPublic = !bucket.storageFiles[idx].isPublic;
	else {
		const target = bucket.storageFiles[idx];
		const fullPath = path$1.resolve(STORAGE_ROOT, target.diskRelativePath);
		try {
			if (fullPath.startsWith(STORAGE_ROOT) && fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
		} catch {}
		bucket.storageFiles.splice(idx, 1);
	}
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function upsertEndpointForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const normalizedPath = `/${(input.path || "/items").replace(/^\/+/, "").replace(/[^a-zA-Z0-9/_-]/g, "-")}`;
	const now = (/* @__PURE__ */ new Date()).toISOString();
	if (input.id) {
		const existing = bucket.endpoints.find((e) => e.id === input.id);
		if (!existing) throw new Error("NOT_FOUND: Endpoint not found.");
		existing.method = input.method;
		existing.path = normalizedPath;
		existing.description = input.description || "";
		existing.handlerType = input.handlerType;
		existing.tableId = input.tableId;
		existing.requireAuth = Boolean(input.requireAuth);
		existing.allowedRoles = input.allowedRoles;
		existing.requestSchemaJson = input.requestSchemaJson;
		existing.responseTemplateJson = input.responseTemplateJson;
		existing.updatedAt = now;
	} else bucket.endpoints.push({
		id: uid("ep"),
		method: input.method,
		path: normalizedPath,
		description: input.description || "",
		handlerType: input.handlerType,
		tableId: input.tableId,
		requireAuth: Boolean(input.requireAuth),
		allowedRoles: input.allowedRoles,
		requestSchemaJson: input.requestSchemaJson,
		responseTemplateJson: input.responseTemplateJson,
		createdAt: now,
		updatedAt: now
	});
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function deleteEndpointForSession(rawSessionId, projectId, endpointId) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	bucket.endpoints = bucket.endpoints.filter((e) => e.id !== endpointId);
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function invokeEndpointForSession(rawSessionId, projectId, method, routePath, body, bearerToken) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const normMethod = method.toUpperCase();
	const normPath = `/${routePath.replace(/^\/+/, "")}`;
	const endpoint = bucket.endpoints.find((e) => e.method === normMethod && e.path === normPath);
	if (!endpoint) return {
		status: 404,
		payload: {
			success: false,
			error: `No API endpoint registered for ${normMethod} ${normPath}.`
		}
	};
	let authUser = null;
	if (bearerToken) authUser = verifyAuthToken(store.tokenSecret, bearerToken);
	if (endpoint.requireAuth && !authUser) return {
		status: 401,
		payload: {
			success: false,
			error: "Authentication bearer token required."
		}
	};
	if (endpoint.allowedRoles && endpoint.allowedRoles.length > 0 && authUser && !endpoint.allowedRoles.includes(authUser.role)) return {
		status: 403,
		payload: {
			success: false,
			error: "Insufficient role permissions."
		}
	};
	if (endpoint.handlerType === "custom_json") {
		let templateObj = {
			ok: true,
			endpoint: endpoint.path
		};
		if (endpoint.responseTemplateJson) try {
			templateObj = JSON.parse(endpoint.responseTemplateJson);
		} catch {
			return {
				status: 500,
				payload: {
					success: false,
					error: "Endpoint response JSON template is invalid."
				}
			};
		}
		return {
			status: 200,
			payload: {
				success: true,
				data: templateObj
			}
		};
	}
	const table = bucket.tables.find((t) => t.id === endpoint.tableId);
	if (!table) return {
		status: 400,
		payload: {
			success: false,
			error: "Endpoint target table does not exist."
		}
	};
	if (endpoint.handlerType === "table_list") {
		const rows = bucket.recordsByTable[table.id] || [];
		return {
			status: 200,
			payload: {
				success: true,
				table: table.name,
				count: rows.length,
				records: rows.map((r) => ({
					id: r.id,
					...r.data,
					createdAt: r.createdAt
				}))
			}
		};
	}
	if (endpoint.handlerType === "table_create") {
		const cleanData = validateAndCoerceRecord(table, body);
		const now = (/* @__PURE__ */ new Date()).toISOString();
		const record = {
			id: uid("rec"),
			tableId: table.id,
			data: cleanData,
			ownerUserId: authUser?.userId,
			createdAt: now,
			updatedAt: now
		};
		if (!bucket.recordsByTable[table.id]) bucket.recordsByTable[table.id] = [];
		bucket.recordsByTable[table.id].unshift(record);
		writeStore(store);
		return {
			status: 201,
			payload: {
				success: true,
				record: {
					id: record.id,
					...record.data
				}
			}
		};
	}
	if (endpoint.handlerType === "table_update") {
		const id = typeof body.id === "string" ? body.id : "";
		const target = (bucket.recordsByTable[table.id] || []).find((r) => r.id === id);
		if (!target) return {
			status: 404,
			payload: {
				success: false,
				error: "Record id not found."
			}
		};
		target.data = validateAndCoerceRecord(table, {
			...target.data,
			...body
		});
		target.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
		writeStore(store);
		return {
			status: 200,
			payload: {
				success: true,
				record: {
					id: target.id,
					...target.data
				}
			}
		};
	}
	if (endpoint.handlerType === "table_delete") {
		const id = typeof body.id === "string" ? body.id : "";
		const prev = (bucket.recordsByTable[table.id] || []).length;
		bucket.recordsByTable[table.id] = (bucket.recordsByTable[table.id] || []).filter((r) => r.id !== id);
		writeStore(store);
		return {
			status: 200,
			payload: {
				success: true,
				deleted: prev - bucket.recordsByTable[table.id].length
			}
		};
	}
	return {
		status: 400,
		payload: {
			success: false,
			error: "Unsupported endpoint handler."
		}
	};
}
function sendTransactionalEmailForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	bucket.emailLogs.unshift({
		id: uid("mail"),
		to: (input.to || "").trim(),
		subject: (input.subject || "Notification").trim(),
		bodyPreview: (input.bodyPreview || "").trim(),
		templateType: input.templateType || "transactional",
		deliveryMode: "local_log",
		createdAt: (/* @__PURE__ */ new Date()).toISOString()
	});
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function upsertEnvVarForSession(rawSessionId, projectId, input) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const cleanKey = (input.key || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
	if (!cleanKey) throw new Error("VALIDATION_ERROR: Environment key is required.");
	if (input.deleteKey) bucket.envVars = bucket.envVars.filter((v) => v.key !== cleanKey);
	else {
		const existing = bucket.envVars.find((v) => v.key === cleanKey);
		const now = (/* @__PURE__ */ new Date()).toISOString();
		if (existing) {
			if (input.value !== void 0) existing.value = input.value;
			if (input.scope) existing.scope = input.scope;
			existing.updatedAt = now;
		} else bucket.envVars.push({
			id: uid("env"),
			key: cleanKey,
			value: input.value || "",
			scope: input.scope || "server",
			updatedAt: now
		});
	}
	writeStore(store);
	return toPublicState(projectId, bucket);
}
function provisionBlueprintForSession(rawSessionId, projectId, blueprint) {
	const sessionHash = hashBackendSessionKey(rawSessionId);
	const store = readStore();
	const bucket = getBucket(store, sessionHash, projectId);
	const now = (/* @__PURE__ */ new Date()).toISOString();
	bucket.authConfig = {
		...bucket.authConfig,
		allowPublicSignup: Boolean(blueprint.authRequired)
	};
	for (const tblSpec of blueprint.tables || []) {
		const normName = normalizeIdentifier(tblSpec.name, "items");
		let table = bucket.tables.find((t) => t.name === normName);
		if (!table) {
			table = {
				id: uid("tbl"),
				name: normName,
				description: tblSpec.description || "",
				accessPolicy: tblSpec.accessPolicy || "authenticated",
				columns: (tblSpec.columns || [{
					name: "title",
					type: "text",
					required: true
				}]).map((c) => ({
					id: uid("col"),
					name: normalizeIdentifier(c.name, "field"),
					type: c.type || "text",
					required: Boolean(c.required)
				})),
				createdAt: now,
				updatedAt: now
			};
			bucket.tables.push(table);
			bucket.recordsByTable[table.id] = [];
			for (const seedRow of tblSpec.seedRows || []) try {
				const clean = validateAndCoerceRecord(table, seedRow);
				bucket.recordsByTable[table.id].push({
					id: uid("rec"),
					tableId: table.id,
					data: clean,
					createdAt: now,
					updatedAt: now
				});
			} catch {}
		}
	}
	for (const epSpec of blueprint.endpoints || []) {
		const normPath = `/${(epSpec.path || "/items").replace(/^\/+/, "")}`;
		const targetTbl = epSpec.tableName ? bucket.tables.find((t) => t.name === normalizeIdentifier(epSpec.tableName, "")) : void 0;
		if (!bucket.endpoints.some((e) => e.method === epSpec.method && e.path === normPath)) bucket.endpoints.push({
			id: uid("ep"),
			method: epSpec.method,
			path: normPath,
			description: epSpec.description,
			handlerType: epSpec.handlerType,
			tableId: targetTbl?.id,
			requireAuth: Boolean(epSpec.requireAuth),
			createdAt: now,
			updatedAt: now
		});
	}
	writeStore(store);
	return toPublicState(projectId, bucket);
}
//#endregion
//#region server/backend/backendRoutes.ts
function getSessionHeader$1(req) {
	const raw = req.headers["x-vf-session"];
	if (Array.isArray(raw)) return raw[0];
	return typeof raw === "string" ? raw : void 0;
}
function getBearerHeader(req) {
	const raw = req.headers.authorization;
	const str = Array.isArray(raw) ? raw[0] : raw;
	if (!str || !str.toLowerCase().startsWith("bearer ")) return void 0;
	return str.slice(7).trim();
}
function sendJson$2(res, statusCode, payload) {
	res.statusCode = statusCode;
	res.setHeader("Content-Type", "application/json");
	res.end(JSON.stringify(payload));
}
function readJsonBody$2(req, maxBytes = 75e5) {
	const preParsed = req.body;
	if (preParsed !== void 0 && preParsed !== null) {
		if (typeof preParsed === "string") try {
			return Promise.resolve(JSON.parse(preParsed || "{}"));
		} catch {
			return Promise.reject(/* @__PURE__ */ new Error("INVALID_JSON"));
		}
		if (typeof preParsed === "object" && !Buffer.isBuffer(preParsed)) return Promise.resolve(preParsed);
	}
	return new Promise((resolve, reject) => {
		let bodyStr = "";
		req.on("data", (chunk) => {
			bodyStr += chunk;
			if (bodyStr.length > maxBytes) {
				req.destroy();
				reject(/* @__PURE__ */ new Error("PAYLOAD_TOO_LARGE"));
			}
		});
		req.on("end", () => {
			try {
				resolve(JSON.parse(bodyStr || "{}"));
			} catch {
				reject(/* @__PURE__ */ new Error("INVALID_JSON"));
			}
		});
		req.on("error", (err) => reject(err));
	});
}
function statusFromError(msg) {
	if (msg.startsWith("UNAUTHORIZED_SESSION") || msg.startsWith("AUTH_INVALID")) return 401;
	if (msg.startsWith("AUTH_DISABLED")) return 403;
	if (msg.startsWith("CONFLICT") || msg.startsWith("DUPLICATE_")) return 409;
	if (msg.startsWith("NOT_FOUND")) return 404;
	return 400;
}
function handleBackendRoute(req, res) {
	res.setHeader("Access-Control-Allow-Origin", "*");
	res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
	res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-VF-Session");
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	const parsedUrl = new URL(req.url || "/", "http://localhost");
	const route = parsedUrl.pathname.replace(/^\/api\/backend/, "") || "/";
	const sessionId = getSessionHeader$1(req);
	const projectIdParam = parsedUrl.searchParams.get("projectId") || "default";
	if (req.method === "GET" && route === "/storage/file") {
		try {
			const file = readStorageFileForSession(sessionId, projectIdParam, parsedUrl.searchParams.get("fileId") || "");
			res.statusCode = 200;
			res.setHeader("Content-Type", file.mimeType);
			res.setHeader("Content-Disposition", `inline; filename="${file.filename.replace(/"/g, "")}"`);
			res.end(file.bytes);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Unable to read storage file.";
			sendJson$2(res, statusFromError(msg), {
				success: false,
				error: msg
			});
		}
		return;
	}
	if (route.startsWith("/invoke/")) {
		const remainder = route.slice(8);
		const slashIdx = remainder.indexOf("/");
		const invokeProj = slashIdx >= 0 ? remainder.slice(0, slashIdx) : remainder;
		const epPath = slashIdx >= 0 ? remainder.slice(slashIdx) : "/";
		const runInvoke = (body) => {
			try {
				const result = invokeEndpointForSession(sessionId, invokeProj || projectIdParam, req.method || "GET", epPath, body, getBearerHeader(req));
				sendJson$2(res, result.status, result.payload);
			} catch (err) {
				const msg = err instanceof Error ? err.message : "Endpoint execution error.";
				sendJson$2(res, statusFromError(msg), {
					success: false,
					error: msg
				});
			}
		};
		if (req.method === "GET" || req.method === "DELETE") runInvoke(Object.fromEntries(parsedUrl.searchParams.entries()));
		else readJsonBody$2(req).then(runInvoke).catch((err) => sendJson$2(res, 400, {
			success: false,
			error: String(err.message || err)
		}));
		return;
	}
	if (req.method === "GET" && route === "/state") {
		try {
			sendJson$2(res, 200, {
				success: true,
				state: getBackendStateForSession(sessionId, projectIdParam)
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Failed to load backend state.";
			sendJson$2(res, statusFromError(msg), {
				success: false,
				error: msg
			});
		}
		return;
	}
	readJsonBody$2(req).then((body) => {
		const pid = typeof body.projectId === "string" && body.projectId ? body.projectId : projectIdParam;
		if (route === "/provision" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: provisionBlueprintForSession(sessionId, pid, body.blueprint)
			});
			return;
		}
		if (route === "/tables" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: createTableForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/tables" && req.method === "PATCH") {
			sendJson$2(res, 200, {
				success: true,
				state: updateTableForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/tables" && req.method === "DELETE") {
			sendJson$2(res, 200, {
				success: true,
				state: deleteTableForSession(sessionId, pid, String(body.tableId || ""))
			});
			return;
		}
		if (route === "/records" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: insertRecordForSession(sessionId, pid, String(body.tableId || ""), body.data || {})
			});
			return;
		}
		if (route === "/records" && (req.method === "PUT" || req.method === "PATCH")) {
			sendJson$2(res, 200, {
				success: true,
				state: updateRecordForSession(sessionId, pid, String(body.tableId || ""), String(body.recordId || ""), body.data || {})
			});
			return;
		}
		if (route === "/records" && req.method === "DELETE") {
			sendJson$2(res, 200, {
				success: true,
				state: deleteRecordForSession(sessionId, pid, String(body.tableId || ""), String(body.recordId || ""))
			});
			return;
		}
		if (route === "/auth/register" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				...registerUserForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/auth/login" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				...loginUserForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/auth/users" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: manageUserForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/auth/config" && req.method === "PATCH") {
			sendJson$2(res, 200, {
				success: true,
				state: updateAuthConfigForSession(sessionId, pid, body.authConfig || {})
			});
			return;
		}
		if (route === "/storage/upload" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: uploadStorageFileForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/storage/manage" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: manageStorageFileForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/endpoints" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: upsertEndpointForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/endpoints" && req.method === "DELETE") {
			sendJson$2(res, 200, {
				success: true,
				state: deleteEndpointForSession(sessionId, pid, String(body.endpointId || ""))
			});
			return;
		}
		if (route === "/email/send" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: sendTransactionalEmailForSession(sessionId, pid, body)
			});
			return;
		}
		if (route === "/env" && req.method === "POST") {
			sendJson$2(res, 200, {
				success: true,
				state: upsertEnvVarForSession(sessionId, pid, body)
			});
			return;
		}
		sendJson$2(res, 404, {
			success: false,
			error: "UNKNOWN_BACKEND_ROUTE"
		});
	}).catch((err) => {
		const msg = err instanceof Error ? err.message : "Backend request error.";
		sendJson$2(res, statusFromError(msg), {
			success: false,
			error: msg
		});
	});
}
//#endregion
//#region server/deploy/providers.ts
function toBuffer(file) {
	return file.encoding === "base64" ? Buffer.from(file.content, "base64") : Buffer.from(file.content, "utf-8");
}
function inferMimeType(filePath) {
	const lower = filePath.toLowerCase();
	if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html; charset=utf-8";
	if (lower.endsWith(".css")) return "text/css; charset=utf-8";
	if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript; charset=utf-8";
	if (lower.endsWith(".json")) return "application/json; charset=utf-8";
	if (lower.endsWith(".svg")) return "image/svg+xml";
	if (lower.endsWith(".png")) return "image/png";
	if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
	if (lower.endsWith(".webp")) return "image/webp";
	if (lower.endsWith(".xml")) return "application/xml";
	if (lower.endsWith(".txt")) return "text/plain; charset=utf-8";
	return "application/octet-stream";
}
async function parseJsonSafe(res) {
	const txt = await res.text();
	try {
		return JSON.parse(txt || "{}");
	} catch {
		return { rawText: txt };
	}
}
const VercelProvider = {
	id: "vercel",
	async verifyCredentials(token) {
		const res = await fetch("https://api.vercel.com/v2/user", { headers: { Authorization: `Bearer ${token}` } });
		const data = await parseJsonSafe(res);
		if (!res.ok || !data?.user) throw new Error(data?.error?.message || `Vercel authentication failed (${res.status}).`);
		return { accountLabel: data.user.username || data.user.email || data.user.name || "Vercel Account" };
	},
	async publishFiles(creds, opts) {
		const vercelFiles = opts.files.map((f) => ({
			file: f.path.replace(/^\/+/, ""),
			data: f.encoding === "base64" ? f.content : Buffer.from(f.content, "utf-8").toString("base64"),
			encoding: "base64"
		}));
		const res = await fetch("https://api.vercel.com/v13/deployments", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${creds.token}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({
				name: opts.siteSlug,
				files: vercelFiles,
				target: opts.environment === "production" ? "production" : void 0,
				projectSettings: { framework: null }
			})
		});
		const data = await parseJsonSafe(res);
		if (!res.ok || !data?.id) throw new Error(data?.error?.message || `Vercel deploy rejected (${res.status}).`);
		const rawUrl = typeof data.url === "string" ? data.url : "";
		const liveUrl = rawUrl.startsWith("http") ? rawUrl : rawUrl ? `https://${rawUrl}` : "";
		return {
			providerDeploymentId: String(data.id),
			providerProjectId: data.projectId ? String(data.projectId) : opts.siteSlug,
			url: liveUrl,
			inspectorUrl: typeof data.inspectorUrl === "string" ? data.inspectorUrl : void 0,
			status: data.readyState === "ERROR" ? "failed" : "published",
			errorMessage: data.readyState === "ERROR" ? "Vercel reported deployment error state." : void 0
		};
	},
	async rollbackDeployment(creds, opts) {
		if (!opts.providerProjectId) return {
			ok: false,
			message: "Vercel project ID missing; promote/rollback requires an existing Vercel project ID."
		};
		const res = await fetch(`https://api.vercel.com/v9/projects/${encodeURIComponent(opts.providerProjectId)}/promote/${encodeURIComponent(opts.providerDeploymentId)}`, {
			method: "POST",
			headers: { Authorization: `Bearer ${creds.token}` }
		});
		const data = await parseJsonSafe(res);
		if (!res.ok) return {
			ok: false,
			message: data?.error?.message || `Vercel rollback failed (${res.status}).`
		};
		return {
			ok: true,
			url: opts.siteSlug ? `https://${opts.siteSlug}.vercel.app` : void 0,
			message: `Promoted Vercel deployment ${opts.providerDeploymentId} to production.`
		};
	},
	async attachCustomDomain(creds, opts) {
		const projectKey = opts.providerProjectId || opts.siteSlug;
		const res = await fetch(`https://api.vercel.com/v10/projects/${encodeURIComponent(projectKey)}/domains`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${creds.token}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({ name: opts.domain })
		});
		const data = await parseJsonSafe(res);
		if (!res.ok) throw new Error(data?.error?.message || `Vercel domain attachment failed (${res.status}).`);
		const instructions = [{
			type: opts.domain.split(".").length <= 2 ? "A" : "CNAME",
			name: opts.domain.split(".").length <= 2 ? "@" : opts.domain.split(".")[0],
			value: opts.domain.split(".").length <= 2 ? "76.76.21.21" : "cname.vercel-dns.com",
			reason: "Point domain traffic to Vercel edge network"
		}];
		if (Array.isArray(data.verification)) data.verification.forEach((v) => {
			if (v?.type && v?.domain && v?.value) instructions.push({
				type: v.type === "TXT" ? "TXT" : "CNAME",
				name: String(v.domain),
				value: String(v.value),
				reason: String(v.reason || "Domain ownership verification")
			});
		});
		return {
			domain: opts.domain,
			providerProjectId: projectKey,
			verified: Boolean(data.verified),
			sslStatus: data.verified ? "active" : "pending",
			dnsInstructions: instructions
		};
	},
	async verifyCustomDomain(creds, opts) {
		const projectKey = opts.providerProjectId || opts.siteSlug;
		const res = await fetch(`https://api.vercel.com/v9/projects/${encodeURIComponent(projectKey)}/domains/${encodeURIComponent(opts.domain)}/verify`, {
			method: "POST",
			headers: { Authorization: `Bearer ${creds.token}` }
		});
		const data = await parseJsonSafe(res);
		if (!res.ok) throw new Error(data?.error?.message || `Domain verification check failed (${res.status}).`);
		const instructions = Array.isArray(data.verification) ? data.verification.filter((v) => v?.domain && v?.value).map((v) => ({
			type: v.type === "TXT" ? "TXT" : "CNAME",
			name: String(v.domain),
			value: String(v.value),
			reason: String(v.reason || "Required DNS verification record")
		})) : [{
			type: "CNAME",
			name: opts.domain,
			value: "cname.vercel-dns.com",
			reason: "Standard Vercel edge CNAME routing"
		}];
		return {
			domain: opts.domain,
			providerProjectId: projectKey,
			verified: Boolean(data.verified),
			sslStatus: data.verified ? "active" : "pending",
			dnsInstructions: instructions
		};
	}
};
const NetlifyProvider = {
	id: "netlify",
	async verifyCredentials(token) {
		const res = await fetch("https://api.netlify.com/api/v1/user", { headers: { Authorization: `Bearer ${token}` } });
		const data = await parseJsonSafe(res);
		if (!res.ok || !data?.id) throw new Error(data?.message || `Netlify authentication failed (${res.status}).`);
		return { accountLabel: data.full_name || data.email || "Netlify Account" };
	},
	async publishFiles(creds, opts) {
		let siteId = opts.existingProviderProjectId;
		if (!siteId) {
			const siteRes = await fetch("https://api.netlify.com/api/v1/sites", {
				method: "POST",
				headers: {
					Authorization: `Bearer ${creds.token}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({ name: `${opts.siteSlug}-${Date.now().toString().slice(-4)}` })
			});
			const siteData = await parseJsonSafe(siteRes);
			if (!siteRes.ok || !siteData?.id) throw new Error(siteData?.message || `Failed to create Netlify site (${siteRes.status}).`);
			siteId = String(siteData.id);
		}
		const filesDigest = {};
		const pathToFile = /* @__PURE__ */ new Map();
		const shaToPaths = /* @__PURE__ */ new Map();
		for (const f of opts.files) {
			const cleanPath = `/${f.path.replace(/^\/+/, "")}`;
			const bytes = toBuffer(f);
			const sha1 = crypto.createHash("sha1").update(bytes).digest("hex");
			filesDigest[cleanPath] = sha1;
			pathToFile.set(cleanPath, {
				cleanPath,
				bytes
			});
			const list = shaToPaths.get(sha1) || [];
			list.push({
				cleanPath,
				bytes
			});
			shaToPaths.set(sha1, list);
		}
		const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(siteId)}/deploys`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${creds.token}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({
				files: filesDigest,
				draft: opts.environment === "preview"
			})
		});
		const deployData = await parseJsonSafe(deployRes);
		if (!deployRes.ok || !deployData?.id) throw new Error(deployData?.message || `Netlify deploy init failed (${deployRes.status}).`);
		const deployId = String(deployData.id);
		const requiredHashes = Array.isArray(deployData.required) ? deployData.required : [];
		for (const hash of requiredHashes) {
			const targets = shaToPaths.get(hash) || [];
			for (const item of targets) {
				const upRes = await fetch(`https://api.netlify.com/api/v1/deploys/${encodeURIComponent(deployId)}/files${item.cleanPath}`, {
					method: "PUT",
					headers: {
						Authorization: `Bearer ${creds.token}`,
						"Content-Type": "application/octet-stream"
					},
					body: new Uint8Array(item.bytes)
				});
				if (!upRes.ok) {
					const upErr = await parseJsonSafe(upRes);
					throw new Error(upErr?.message || `Failed uploading file ${item.cleanPath} to Netlify (${upRes.status}).`);
				}
			}
		}
		const finalData = await parseJsonSafe(await fetch(`https://api.netlify.com/api/v1/deploys/${encodeURIComponent(deployId)}`, { headers: { Authorization: `Bearer ${creds.token}` } }));
		const liveUrl = String(finalData.deploy_ssl_url || finalData.ssl_url || finalData.url || deployData.deploy_ssl_url || deployData.ssl_url || "");
		return {
			providerDeploymentId: deployId,
			providerProjectId: siteId,
			url: liveUrl,
			inspectorUrl: typeof finalData.admin_url === "string" ? finalData.admin_url : void 0,
			status: finalData.state === "error" ? "failed" : "published",
			errorMessage: finalData.state === "error" ? String(finalData.error_message || "Netlify build error.") : void 0
		};
	},
	async rollbackDeployment(creds, opts) {
		if (!opts.providerProjectId) return {
			ok: false,
			message: "Netlify site ID missing for restore."
		};
		const res = await fetch(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(opts.providerProjectId)}/deploys/${encodeURIComponent(opts.providerDeploymentId)}/restore`, {
			method: "POST",
			headers: { Authorization: `Bearer ${creds.token}` }
		});
		const data = await parseJsonSafe(res);
		if (!res.ok) return {
			ok: false,
			message: data?.message || `Netlify rollback failed (${res.status}).`
		};
		return {
			ok: true,
			url: String(data.ssl_url || data.url || ""),
			message: `Restored Netlify deploy ${opts.providerDeploymentId} as active production release.`
		};
	},
	async attachCustomDomain(creds, opts) {
		if (!opts.providerProjectId) throw new Error("Publish the website to a Netlify site before attaching a custom domain.");
		const res = await fetch(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(opts.providerProjectId)}`, {
			method: "PATCH",
			headers: {
				Authorization: `Bearer ${creds.token}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({ custom_domain: opts.domain })
		});
		const data = await parseJsonSafe(res);
		if (!res.ok) throw new Error(data?.message || `Netlify custom domain update failed (${res.status}).`);
		const targetSub = String(data.subdomain ? `${data.subdomain}.netlify.app` : "apex-loadbalancer.netlify.com");
		const isApex = opts.domain.split(".").length <= 2;
		return {
			domain: opts.domain,
			providerProjectId: opts.providerProjectId,
			verified: Boolean(data.ssl),
			sslStatus: data.ssl ? "active" : "pending",
			dnsInstructions: [isApex ? {
				type: "A",
				name: "@",
				value: "75.2.60.5",
				reason: "Point apex domain A record to Netlify load balancer"
			} : {
				type: "CNAME",
				name: opts.domain.split(".")[0],
				value: targetSub,
				reason: "Point subdomain CNAME to your Netlify site hostname"
			}]
		};
	},
	async verifyCustomDomain(creds, opts) {
		if (!opts.providerProjectId) throw new Error("Missing Netlify site ID.");
		const res = await fetch(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(opts.providerProjectId)}`, { headers: { Authorization: `Bearer ${creds.token}` } });
		const data = await parseJsonSafe(res);
		if (!res.ok) throw new Error(data?.message || `Netlify domain status check failed (${res.status}).`);
		const sslActive = String(data.custom_domain || "").toLowerCase() === opts.domain.toLowerCase() && Boolean(data.ssl);
		return {
			domain: opts.domain,
			providerProjectId: opts.providerProjectId,
			verified: sslActive,
			sslStatus: sslActive ? "active" : "pending",
			dnsInstructions: [{
				type: "CNAME",
				name: opts.domain,
				value: String(data.default_domain || `${data.subdomain || opts.siteSlug}.netlify.app`),
				reason: "Verify DNS propagation matches Netlify site custom_domain"
			}]
		};
	}
};
const CloudflarePagesProvider = {
	id: "cloudflare",
	async verifyCredentials(token, accountId) {
		const cleanAcc = (accountId || "").trim();
		if (!cleanAcc) throw new Error("Cloudflare Account ID is required along with API Token.");
		const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cleanAcc)}/pages/projects`, { headers: { Authorization: `Bearer ${token}` } });
		const data = await parseJsonSafe(res);
		if (!res.ok || data?.success === false) {
			const msg = data?.errors?.[0]?.message || `Cloudflare verification failed (${res.status}).`;
			throw new Error(msg);
		}
		return {
			accountLabel: `Cloudflare Account (${cleanAcc.slice(0, 6)}...)`,
			extraAccountId: cleanAcc
		};
	},
	async publishFiles(creds, opts) {
		const accountId = (creds.accountId || "").trim();
		if (!accountId) throw new Error("Missing Cloudflare Account ID.");
		const projectName = opts.siteSlug;
		if ((await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}`, { headers: { Authorization: `Bearer ${creds.token}` } })).status === 404) {
			const createRes = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${creds.token}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({
					name: projectName,
					production_branch: "main"
				})
			});
			const createData = await parseJsonSafe(createRes);
			if (!createRes.ok || createData?.success === false) throw new Error(createData?.errors?.[0]?.message || `Failed to initialize Cloudflare Pages project.`);
		}
		const tokenRes = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/upload-token`, { headers: { Authorization: `Bearer ${creds.token}` } });
		const tokenData = await parseJsonSafe(tokenRes);
		const jwt = tokenData?.result?.jwt;
		if (!tokenRes.ok || !jwt) throw new Error(tokenData?.errors?.[0]?.message || `Failed to obtain Cloudflare Direct Upload token.`);
		const manifest = {};
		const uploadBatch = [];
		for (const f of opts.files) {
			const cleanPath = `/${f.path.replace(/^\/+/, "")}`;
			const bytes = toBuffer(f);
			const key = crypto.createHash("md5").update(bytes).digest("hex");
			manifest[cleanPath] = key;
			uploadBatch.push({
				key,
				value: bytes.toString("base64"),
				metadata: { contentType: inferMimeType(cleanPath) },
				base64: true
			});
		}
		const uploadRes = await fetch("https://api.cloudflare.com/client/v4/pages/assets/upload", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${jwt}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify(uploadBatch)
		});
		const uploadData = await parseJsonSafe(uploadRes);
		if (!uploadRes.ok || uploadData?.success === false) throw new Error(uploadData?.errors?.[0]?.message || `Cloudflare Pages asset upload failed (${uploadRes.status}).`);
		const formData = new FormData();
		formData.append("manifest", JSON.stringify(manifest));
		formData.append("branch", opts.environment === "production" ? "main" : "preview");
		const deployRes = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/deployments`, {
			method: "POST",
			headers: { Authorization: `Bearer ${creds.token}` },
			body: formData
		});
		const deployData = await parseJsonSafe(deployRes);
		if (!deployRes.ok || !deployData?.result?.id) throw new Error(deployData?.errors?.[0]?.message || `Cloudflare Pages deployment failed (${deployRes.status}).`);
		const r = deployData.result;
		return {
			providerDeploymentId: String(r.id),
			providerProjectId: projectName,
			url: String(r.url || `https://${projectName}.pages.dev`),
			status: r.latest_stage?.status === "failure" ? "failed" : "published"
		};
	},
	async rollbackDeployment(creds, opts) {
		const accountId = (creds.accountId || "").trim();
		const projectName = opts.providerProjectId || opts.siteSlug;
		const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/deployments/${encodeURIComponent(opts.providerDeploymentId)}/rollback`, {
			method: "POST",
			headers: { Authorization: `Bearer ${creds.token}` }
		});
		const data = await parseJsonSafe(res);
		if (!res.ok || data?.success === false) return {
			ok: false,
			message: data?.errors?.[0]?.message || `Cloudflare rollback failed (${res.status}).`
		};
		return {
			ok: true,
			url: String(data?.result?.url || `https://${projectName}.pages.dev`),
			message: `Rolled back Cloudflare Pages project "${projectName}" to deployment ${opts.providerDeploymentId}.`
		};
	},
	async attachCustomDomain(creds, opts) {
		const accountId = (creds.accountId || "").trim();
		const projectName = opts.providerProjectId || opts.siteSlug;
		const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/domains`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${creds.token}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({ name: opts.domain })
		});
		const data = await parseJsonSafe(res);
		if (!res.ok || data?.success === false) throw new Error(data?.errors?.[0]?.message || `Cloudflare custom domain registration failed (${res.status}).`);
		const verified = (data.result || {}).status === "active";
		return {
			domain: opts.domain,
			providerProjectId: projectName,
			verified,
			sslStatus: verified ? "active" : "pending",
			dnsInstructions: [{
				type: "CNAME",
				name: opts.domain,
				value: `${projectName}.pages.dev`,
				reason: "Route custom domain via CNAME to Cloudflare Pages project"
			}]
		};
	},
	async verifyCustomDomain(creds, opts) {
		const accountId = (creds.accountId || "").trim();
		const projectName = opts.providerProjectId || opts.siteSlug;
		const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/domains/${encodeURIComponent(opts.domain)}`, { headers: { Authorization: `Bearer ${creds.token}` } });
		const data = await parseJsonSafe(res);
		if (!res.ok || data?.success === false) throw new Error(data?.errors?.[0]?.message || `Cloudflare domain status check failed (${res.status}).`);
		const r = data.result || {};
		const verified = r.status === "active";
		return {
			domain: opts.domain,
			providerProjectId: projectName,
			verified,
			sslStatus: verified ? "active" : "pending",
			dnsInstructions: [{
				type: "CNAME",
				name: opts.domain,
				value: `${projectName}.pages.dev`,
				reason: `Current Cloudflare domain status: ${r.status || "pending"}`
			}]
		};
	}
};
function getProviderAdapter(id) {
	switch (id) {
		case "vercel": return VercelProvider;
		case "netlify": return NetlifyProvider;
		case "cloudflare": return CloudflarePagesProvider;
	}
}
//#endregion
//#region server/deploy/deployService.ts
const VAULT_BASE_DIR = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ? os.tmpdir() : process.cwd();
const VAULT_FILE_PATH = path$1.resolve(VAULT_BASE_DIR, ".vf-server-deploy-vault.json");
const ALLOWED_STATIC_EXTENSIONS = /* @__PURE__ */ new Set([
	".html",
	".htm",
	".css",
	".js",
	".mjs",
	".json",
	".svg",
	".png",
	".jpg",
	".jpeg",
	".webp",
	".gif",
	".ico",
	".woff",
	".woff2",
	".txt",
	".xml",
	".webmanifest"
]);
const FORBIDDEN_PATTERNS = [
	"..",
	"\\",
	"\0"
];
const PROVIDER_METADATA = {
	vercel: {
		id: "vercel",
		name: "Vercel",
		tagline: "Instant global Edge deployments with preview & production URLs",
		supportsRollback: true,
		supportsCustomDomains: true,
		freeTierSummary: "Hobby plan includes unlimited static sites, HTTPS & vercel.app subdomains.",
		potentialChargesNote: "Commercial/team usage or excess bandwidth may require paid Vercel Pro.",
		requiredScopes: "Personal Access Token with project & deployment write scope.",
		docsUrl: "https://vercel.com/account/tokens"
	},
	netlify: {
		id: "netlify",
		name: "Netlify",
		tagline: "Atomic static site deploys with instant rollbacks and DNS management",
		supportsRollback: true,
		supportsCustomDomains: true,
		freeTierSummary: "Starter plan includes 100 GB bandwidth/month and netlify.app URLs.",
		potentialChargesNote: "Extra team seats or bandwidth beyond free quota incur usage charges.",
		requiredScopes: "Netlify Personal Access Token (OAuth/PAT).",
		docsUrl: "https://app.netlify.com/user/applications#personal-access-tokens"
	},
	cloudflare: {
		id: "cloudflare",
		name: "Cloudflare Pages",
		tagline: "Direct upload edge publishing on *.pages.dev with unlimited static bandwidth",
		supportsRollback: true,
		supportsCustomDomains: true,
		freeTierSummary: "Free tier offers unlimited bandwidth/requests on *.pages.dev.",
		potentialChargesNote: "Paid Workers/KV/Pro zone add-ons apply only if separately enabled.",
		requiredScopes: "Account ID + API Token with \"Cloudflare Pages: Edit\" permission.",
		docsUrl: "https://dash.cloudflare.com/profile/api-tokens"
	}
};
function readVault() {
	try {
		if (fs.existsSync(VAULT_FILE_PATH)) {
			const raw = fs.readFileSync(VAULT_FILE_PATH, "utf-8");
			const parsed = JSON.parse(raw);
			if (parsed && typeof parsed.sessions === "object") return parsed;
		}
	} catch {}
	return { sessions: {} };
}
function writeVault(vault) {
	try {
		fs.writeFileSync(VAULT_FILE_PATH, JSON.stringify(vault, null, 2), { mode: 384 });
	} catch (err) {
		console.error("[DeployService] Unable to persist server vault:", err);
	}
}
function hashSessionKey(rawSessionId) {
	const clean = (rawSessionId || "").trim();
	if (!clean || clean.length < 12) throw new Error("UNAUTHORIZED_SESSION: Missing valid workspace authorization session.");
	return crypto.createHash("sha256").update(clean).digest("hex");
}
function getOrCreateSessionBucket(vault, sessionHash) {
	if (!vault.sessions[sessionHash]) vault.sessions[sessionHash] = {
		credentials: {},
		envAuthorized: {},
		deployments: [],
		domains: []
	};
	return vault.sessions[sessionHash];
}
function getEnvTokenForProvider(provider) {
	if (provider === "vercel") return { token: process.env.VERCEL_TOKEN?.trim() };
	if (provider === "netlify") return { token: process.env.NETLIFY_AUTH_TOKEN?.trim() || process.env.NETLIFY_TOKEN?.trim() };
	if (provider === "cloudflare") return {
		token: process.env.CLOUDFLARE_API_TOKEN?.trim(),
		accountId: process.env.CLOUDFLARE_ACCOUNT_ID?.trim()
	};
	return {};
}
function resolveSessionCredentials(bucket, provider) {
	const explicit = bucket.credentials[provider];
	if (explicit?.token) return explicit;
	if (bucket.envAuthorized[provider]) {
		const envCfg = getEnvTokenForProvider(provider);
		if (envCfg.token) return {
			provider,
			token: envCfg.token,
			accountId: envCfg.accountId,
			accountLabel: "Server Environment Credential",
			source: "server-env"
		};
	}
	return null;
}
function listProvidersForSession(rawSessionId) {
	const sessionHash = hashSessionKey(rawSessionId);
	const bucket = getOrCreateSessionBucket(readVault(), sessionHash);
	return [
		"vercel",
		"netlify",
		"cloudflare"
	].map((id) => {
		const meta = PROVIDER_METADATA[id];
		const resolved = resolveSessionCredentials(bucket, id);
		const envCfg = getEnvTokenForProvider(id);
		const hasServerEnvToken = Boolean(envCfg.token && (id !== "cloudflare" || envCfg.accountId));
		return {
			...meta,
			connected: Boolean(resolved?.token),
			hasServerEnvToken,
			accountLabel: resolved?.accountLabel
		};
	});
}
async function connectProviderForSession(rawSessionId, input) {
	const sessionHash = hashSessionKey(rawSessionId);
	if (!input.acknowledgedCostTerms) throw new Error("AUTHORIZATION_REQUIRED: Acknowledge provider terms and free-tier boundaries first.");
	const adapter = getProviderAdapter(input.provider);
	const vault = readVault();
	const bucket = getOrCreateSessionBucket(vault, sessionHash);
	if (input.useServerEnv) {
		const envCfg = getEnvTokenForProvider(input.provider);
		if (!envCfg.token) throw new Error(`No server environment token configured for ${input.provider}.`);
		const verified = await adapter.verifyCredentials(envCfg.token, envCfg.accountId);
		bucket.envAuthorized[input.provider] = true;
		delete bucket.credentials[input.provider];
		writeVault(vault);
		return {
			provider: input.provider,
			accountLabel: verified.accountLabel
		};
	}
	const cleanToken = (input.token || "").trim();
	if (!cleanToken) throw new Error("API token is required to authorize hosting provider.");
	const verified = await adapter.verifyCredentials(cleanToken, input.accountId);
	bucket.credentials[input.provider] = {
		provider: input.provider,
		token: cleanToken,
		accountId: verified.extraAccountId || input.accountId?.trim(),
		accountLabel: verified.accountLabel,
		source: "session"
	};
	writeVault(vault);
	return {
		provider: input.provider,
		accountLabel: verified.accountLabel
	};
}
function disconnectProviderForSession(rawSessionId, provider) {
	const sessionHash = hashSessionKey(rawSessionId);
	const vault = readVault();
	const bucket = getOrCreateSessionBucket(vault, sessionHash);
	delete bucket.credentials[provider];
	delete bucket.envAuthorized[provider];
	writeVault(vault);
}
function validateDeployFiles(files) {
	if (!Array.isArray(files) || files.length === 0) throw new Error("INVALID_BUILD: Production build contains zero files.");
	if (files.length > 160) throw new Error("INVALID_BUILD: Build exceeds 160 file limit.");
	const seenPaths = /* @__PURE__ */ new Set();
	const safeFiles = [];
	let totalBytes = 0;
	let hasIndexHtml = false;
	for (const raw of files) {
		if (!raw || typeof raw.path !== "string" || typeof raw.content !== "string") throw new Error("INVALID_BUILD: Malformed file payload.");
		if (FORBIDDEN_PATTERNS.some((p) => raw.path.includes(p))) throw new Error(`SECURITY_BLOCKED: Illegal path sequence in "${raw.path}".`);
		const cleanPath = raw.path.replace(/^\/+/, "").trim();
		if (!cleanPath || seenPaths.has(cleanPath)) throw new Error(`INVALID_BUILD: Duplicate or empty path "${raw.path}".`);
		seenPaths.add(cleanPath);
		const ext = path$1.extname(cleanPath).toLowerCase();
		if (!ALLOWED_STATIC_EXTENSIONS.has(ext)) throw new Error(`SECURITY_BLOCKED: Disallowed file type "${ext}" in "${cleanPath}".`);
		if (cleanPath === "index.html") hasIndexHtml = true;
		const encoding = raw.encoding === "base64" ? "base64" : "utf-8";
		const byteLength = encoding === "base64" ? Buffer.from(raw.content, "base64").byteLength : Buffer.byteLength(raw.content, "utf-8");
		if (byteLength > 5242880) throw new Error(`INVALID_BUILD: File "${cleanPath}" exceeds 5 MB single-file limit.`);
		totalBytes += byteLength;
		if (totalBytes > 26214400) throw new Error("INVALID_BUILD: Total production bundle exceeds 25 MB upload budget.");
		safeFiles.push({
			path: cleanPath,
			content: raw.content,
			encoding
		});
	}
	if (!hasIndexHtml) throw new Error("INVALID_BUILD: Production website must include root \"index.html\".");
	return {
		safeFiles,
		totalBytes
	};
}
function sanitizeSiteSlug(raw) {
	return raw.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || `vf-site-${Date.now().toString().slice(-6)}`;
}
async function publishWebsiteForSession(rawSessionId, input) {
	const sessionHash = hashSessionKey(rawSessionId);
	const { safeFiles, totalBytes } = validateDeployFiles(input.files);
	const vault = readVault();
	const bucket = getOrCreateSessionBucket(vault, sessionHash);
	const creds = resolveSessionCredentials(bucket, input.provider);
	if (!creds) throw new Error(`PROVIDER_NOT_CONNECTED: Connect and authorize ${PROVIDER_METADATA[input.provider].name} before publishing.`);
	const projectId = (input.projectId || "default").trim();
	const existingForProj = bucket.deployments.filter((d) => d.projectId === projectId && d.provider === input.provider);
	const previousProviderProjId = existingForProj.find((d) => d.providerProjectId)?.providerProjectId;
	const nextVersion = existingForProj.length + 1;
	const siteSlug = sanitizeSiteSlug(input.siteSlug || input.projectName);
	const environment = input.environment === "preview" ? "preview" : "production";
	const now = (/* @__PURE__ */ new Date()).toISOString();
	const record = {
		id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
		projectId,
		projectName: input.projectName || "VisualForge Site",
		siteSlug,
		provider: input.provider,
		environment,
		buildVersion: nextVersion,
		status: "uploading",
		createdAt: now,
		updatedAt: now,
		fileCount: safeFiles.length,
		totalBytes
	};
	try {
		const result = await getProviderAdapter(input.provider).publishFiles(creds, {
			siteSlug,
			projectName: record.projectName,
			environment,
			files: safeFiles,
			existingProviderProjectId: previousProviderProjId
		});
		record.status = result.status === "failed" ? "failed" : "published";
		record.url = result.url;
		record.inspectorUrl = result.inspectorUrl;
		record.providerDeploymentId = result.providerDeploymentId;
		record.providerProjectId = result.providerProjectId;
		record.errorMessage = result.errorMessage;
		record.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
		bucket.deployments = [record, ...bucket.deployments].slice(0, 60);
		writeVault(vault);
		return record;
	} catch (err) {
		record.status = "failed";
		record.errorMessage = err instanceof Error ? err.message : "Deployment request failed.";
		record.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
		bucket.deployments = [record, ...bucket.deployments].slice(0, 60);
		writeVault(vault);
		return record;
	}
}
function getDeploymentsForSession(rawSessionId, projectId) {
	const sessionHash = hashSessionKey(rawSessionId);
	const bucket = getOrCreateSessionBucket(readVault(), sessionHash);
	return {
		deployments: projectId ? bucket.deployments.filter((d) => d.projectId === projectId) : bucket.deployments,
		domains: projectId ? bucket.domains.filter((d) => d.projectId === projectId) : bucket.domains
	};
}
async function rollbackDeploymentForSession(rawSessionId, deploymentId) {
	const sessionHash = hashSessionKey(rawSessionId);
	const vault = readVault();
	const bucket = getOrCreateSessionBucket(vault, sessionHash);
	const target = bucket.deployments.find((d) => d.id === deploymentId);
	if (!target) throw new Error("NOT_FOUND: Deployment record not found in your workspace session.");
	if (!target.providerDeploymentId) throw new Error("ROLLBACK_UNAVAILABLE: Target deployment has no provider deployment ID.");
	const creds = resolveSessionCredentials(bucket, target.provider);
	if (!creds) throw new Error(`PROVIDER_NOT_CONNECTED: Reconnect ${target.provider} to perform rollback.`);
	const res = await getProviderAdapter(target.provider).rollbackDeployment(creds, {
		providerProjectId: target.providerProjectId,
		providerDeploymentId: target.providerDeploymentId,
		siteSlug: target.siteSlug
	});
	if (!res.ok) throw new Error(res.message);
	target.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
	const promotedRecord = {
		...target,
		id: `dep-rb-${Date.now()}`,
		buildVersion: bucket.deployments.length + 1,
		status: "published",
		url: res.url || target.url,
		createdAt: (/* @__PURE__ */ new Date()).toISOString(),
		updatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	bucket.deployments = [promotedRecord, ...bucket.deployments].slice(0, 60);
	writeVault(vault);
	return {
		record: promotedRecord,
		message: res.message
	};
}
async function addCustomDomainForSession(rawSessionId, input) {
	const sessionHash = hashSessionKey(rawSessionId);
	const cleanDomain = (input.domain || "").trim().toLowerCase();
	if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(cleanDomain)) throw new Error("INVALID_DOMAIN: Enter a valid hostname such as example.com or www.example.com.");
	const vault = readVault();
	const bucket = getOrCreateSessionBucket(vault, sessionHash);
	const creds = resolveSessionCredentials(bucket, input.provider);
	if (!creds) throw new Error(`PROVIDER_NOT_CONNECTED: Authorize ${input.provider} first.`);
	const resolvedProjId = input.providerProjectId || bucket.deployments.find((d) => d.projectId === input.projectId && d.provider === input.provider && d.providerProjectId)?.providerProjectId;
	const attached = await getProviderAdapter(input.provider).attachCustomDomain(creds, {
		domain: cleanDomain,
		providerProjectId: resolvedProjId,
		siteSlug: sanitizeSiteSlug(input.siteSlug)
	});
	const record = {
		id: `dom-${Date.now()}`,
		projectId: input.projectId,
		provider: input.provider,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		...attached
	};
	bucket.domains = [record, ...bucket.domains.filter((d) => !(d.domain === cleanDomain && d.projectId === input.projectId))];
	writeVault(vault);
	return record;
}
async function verifyCustomDomainForSession(rawSessionId, domainId) {
	const sessionHash = hashSessionKey(rawSessionId);
	const vault = readVault();
	const bucket = getOrCreateSessionBucket(vault, sessionHash);
	const existing = bucket.domains.find((d) => d.id === domainId);
	if (!existing) throw new Error("NOT_FOUND: Custom domain entry not found.");
	const creds = resolveSessionCredentials(bucket, existing.provider);
	if (!creds) throw new Error(`PROVIDER_NOT_CONNECTED: Reconnect ${existing.provider} to check DNS verification.`);
	const verifiedRes = await getProviderAdapter(existing.provider).verifyCustomDomain(creds, {
		domain: existing.domain,
		providerProjectId: existing.providerProjectId,
		siteSlug: existing.projectId
	});
	const updated = {
		...existing,
		...verifiedRes,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	bucket.domains = bucket.domains.map((d) => d.id === domainId ? updated : d);
	writeVault(vault);
	return updated;
}
function getSubdomainArchitectureBlueprint(projectSlug) {
	const configuredDomain = process.env.VF_MANAGED_DOMAIN?.trim() || null;
	const cleanSlug = sanitizeSiteSlug(projectSlug || "my-site");
	const hasEdgeZone = Boolean(configuredDomain && (process.env.CLOUDFLARE_API_TOKEN?.trim() || process.env.VERCEL_TOKEN?.trim()));
	return {
		configured: hasEdgeZone,
		managedDomain: configuredDomain,
		exampleFormat: configuredDomain ? `https://${cleanSlug}.${configuredDomain}` : `https://${cleanSlug}.rebuild.example`,
		statusLabel: hasEdgeZone ? `Managed subdomain zone active (${configuredDomain})` : "Architectural Blueprint Only — No Rebuild-owned wildcard domain provisioned on server",
		requirementsChecklist: [
			{
				key: "domain_ownership",
				label: "Verified Domain Ownership & Wildcard DNS",
				satisfied: Boolean(configuredDomain),
				detail: configuredDomain ? `Server configured for *.${configuredDomain}` : "Requires owning a real domain and configuring VF_MANAGED_DOMAIN in server .env with wildcard CNAME (* -> edge host)."
			},
			{
				key: "ssl_wildcard",
				label: "Wildcard TLS/SSL Certificate Issuance",
				satisfied: hasEdgeZone,
				detail: "Automated edge wildcard TLS via Cloudflare Universal SSL or Vercel wildcard cert verification."
			},
			{
				key: "tenant_mapping",
				label: "Tenant Project-to-Subdomain Ownership Binding",
				satisfied: true,
				detail: "Each project maps strictly to its authenticated workspace session slug to block subdomain hijacking."
			},
			{
				key: "security_boundaries",
				label: "Cross-Origin & Session Isolation Headers",
				satisfied: true,
				detail: "Static tenant sites must be isolated from Rebuild app cookies/localStorage origin using separate eTLD+1 subdomains."
			}
		],
		securityNotes: [
			"Never share Rebuild app session cookies onto published tenant *.subdomain origins.",
			"Enforce per-user slug ownership reservations before issuing DNS CNAME/hostname records.",
			"Validate uploaded static assets server-side and reject executable server scripts."
		]
	};
}
//#endregion
//#region server/deploy/deployRoutes.ts
function isValidProvider(val) {
	return val === "vercel" || val === "netlify" || val === "cloudflare";
}
function getSessionHeader(req) {
	const raw = req.headers["x-vf-session"];
	if (Array.isArray(raw)) return raw[0];
	return typeof raw === "string" ? raw : void 0;
}
function sendJson$1(res, statusCode, payload) {
	res.statusCode = statusCode;
	res.setHeader("Content-Type", "application/json");
	res.end(JSON.stringify(payload));
}
function readJsonBody$1(req, maxBytes) {
	const preParsed = req.body;
	if (preParsed !== void 0 && preParsed !== null) {
		if (typeof preParsed === "string") try {
			return Promise.resolve(JSON.parse(preParsed || "{}"));
		} catch {
			return Promise.reject(/* @__PURE__ */ new Error("INVALID_JSON"));
		}
		if (typeof preParsed === "object" && !Buffer.isBuffer(preParsed)) return Promise.resolve(preParsed);
	}
	return new Promise((resolve, reject) => {
		let bodyStr = "";
		req.on("data", (chunk) => {
			bodyStr += chunk;
			if (bodyStr.length > maxBytes) {
				req.destroy();
				reject(/* @__PURE__ */ new Error("PAYLOAD_TOO_LARGE"));
			}
		});
		req.on("end", () => {
			try {
				resolve(JSON.parse(bodyStr || "{}"));
			} catch {
				reject(/* @__PURE__ */ new Error("INVALID_JSON"));
			}
		});
		req.on("error", (err) => reject(err));
	});
}
function handleAuthErrorStatus(msg) {
	if (msg.startsWith("UNAUTHORIZED_SESSION") || msg.startsWith("AUTHORIZATION_REQUIRED")) return 401;
	if (msg.startsWith("PROVIDER_NOT_CONNECTED")) return 403;
	if (msg.startsWith("SECURITY_BLOCKED") || msg.startsWith("INVALID_")) return 400;
	if (msg.startsWith("NOT_FOUND")) return 404;
	return 400;
}
function handleDeployRoute(req, res) {
	res.setHeader("Access-Control-Allow-Origin", "*");
	res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
	res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-VF-Session");
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	const parsedUrl = new URL(req.url || "/", "http://localhost");
	const route = parsedUrl.pathname.replace(/^\/api\/deploy/, "") || "/";
	const sessionId = getSessionHeader(req);
	if (req.method === "GET" && route === "/providers") {
		try {
			sendJson$1(res, 200, {
				success: true,
				providers: listProvidersForSession(sessionId)
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Unable to list hosting providers.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		}
		return;
	}
	if (req.method === "GET" && route === "/history") {
		try {
			sendJson$1(res, 200, {
				success: true,
				...getDeploymentsForSession(sessionId, parsedUrl.searchParams.get("projectId") || void 0)
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Unable to fetch deployment history.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		}
		return;
	}
	if (req.method === "GET" && route === "/subdomain-blueprint") {
		sendJson$1(res, 200, {
			success: true,
			blueprint: getSubdomainArchitectureBlueprint(parsedUrl.searchParams.get("slug") || "my-site")
		});
		return;
	}
	if (req.method !== "POST") {
		sendJson$1(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED"
		});
		return;
	}
	if (route === "/connect") {
		readJsonBody$1(req, 32e3).then(async (body) => {
			if (!isValidProvider(body.provider)) {
				sendJson$1(res, 400, {
					success: false,
					error: "Unsupported hosting provider."
				});
				return;
			}
			sendJson$1(res, 200, {
				success: true,
				...await connectProviderForSession(sessionId, {
					provider: body.provider,
					token: typeof body.token === "string" ? body.token : void 0,
					accountId: typeof body.accountId === "string" ? body.accountId : void 0,
					useServerEnv: Boolean(body.useServerEnv),
					acknowledgedCostTerms: Boolean(body.acknowledgedCostTerms)
				})
			});
		}).catch((err) => {
			const msg = err instanceof Error ? err.message : "Failed to connect hosting provider.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		});
		return;
	}
	if (route === "/disconnect") {
		readJsonBody$1(req, 16e3).then((body) => {
			if (!isValidProvider(body.provider)) {
				sendJson$1(res, 400, {
					success: false,
					error: "Invalid provider."
				});
				return;
			}
			disconnectProviderForSession(sessionId, body.provider);
			sendJson$1(res, 200, { success: true });
		}).catch((err) => {
			const msg = err instanceof Error ? err.message : "Failed to disconnect provider.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		});
		return;
	}
	if (route === "/publish") {
		readJsonBody$1(req, 28e6).then(async (body) => {
			if (!isValidProvider(body.provider)) {
				sendJson$1(res, 400, {
					success: false,
					error: "Select a supported hosting provider."
				});
				return;
			}
			const record = await publishWebsiteForSession(sessionId, {
				projectId: typeof body.projectId === "string" ? body.projectId : "default",
				projectName: typeof body.projectName === "string" ? body.projectName : "VisualForge Site",
				siteSlug: typeof body.siteSlug === "string" ? body.siteSlug : void 0,
				provider: body.provider,
				environment: body.environment === "preview" ? "preview" : "production",
				files: Array.isArray(body.files) ? body.files : []
			});
			sendJson$1(res, record.status === "failed" ? 502 : 200, {
				success: record.status !== "failed",
				record,
				error: record.errorMessage
			});
		}).catch((err) => {
			const msg = err instanceof Error ? err.message : "Publish failed.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		});
		return;
	}
	if (route === "/rollback") {
		readJsonBody$1(req, 16e3).then(async (body) => {
			const deploymentId = typeof body.deploymentId === "string" ? body.deploymentId : "";
			sendJson$1(res, 200, {
				success: true,
				...await rollbackDeploymentForSession(sessionId, deploymentId)
			});
		}).catch((err) => {
			const msg = err instanceof Error ? err.message : "Rollback failed.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		});
		return;
	}
	if (route === "/domains") {
		readJsonBody$1(req, 32e3).then(async (body) => {
			if (!isValidProvider(body.provider)) {
				sendJson$1(res, 400, {
					success: false,
					error: "Valid hosting provider is required."
				});
				return;
			}
			sendJson$1(res, 200, {
				success: true,
				domain: await addCustomDomainForSession(sessionId, {
					projectId: typeof body.projectId === "string" ? body.projectId : "default",
					provider: body.provider,
					domain: typeof body.domain === "string" ? body.domain : "",
					providerProjectId: typeof body.providerProjectId === "string" ? body.providerProjectId : void 0,
					siteSlug: typeof body.siteSlug === "string" ? body.siteSlug : "site"
				})
			});
		}).catch((err) => {
			const msg = err instanceof Error ? err.message : "Custom domain configuration failed.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		});
		return;
	}
	if (route === "/domains/verify") {
		readJsonBody$1(req, 16e3).then(async (body) => {
			const domainId = typeof body.domainId === "string" ? body.domainId : "";
			sendJson$1(res, 200, {
				success: true,
				domain: await verifyCustomDomainForSession(sessionId, domainId)
			});
		}).catch((err) => {
			const msg = err instanceof Error ? err.message : "Domain verification failed.";
			sendJson$1(res, handleAuthErrorStatus(msg), {
				success: false,
				error: msg
			});
		});
		return;
	}
	sendJson$1(res, 404, {
		success: false,
		error: "UNKNOWN_DEPLOY_ROUTE"
	});
}
//#endregion
//#region server/aiBackendPlugin.ts
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootEnv = path.resolve(__dirname, "..", ".env");
function loadLocalEnvIfPresent(overrideLocal = false) {
	if (fs.existsSync(projectRootEnv)) dotenv.config({
		path: projectRootEnv,
		override: overrideLocal
	});
}
loadLocalEnvIfPresent(false);
function readJsonBody(req, maxBytes) {
	const preParsed = req.body;
	if (preParsed !== void 0 && preParsed !== null) {
		if (typeof preParsed === "string") try {
			return Promise.resolve(JSON.parse(preParsed || "{}"));
		} catch {
			return Promise.reject(/* @__PURE__ */ new Error("INVALID_JSON"));
		}
		if (typeof preParsed === "object" && !Buffer.isBuffer(preParsed)) return Promise.resolve(preParsed);
	}
	return new Promise((resolve, reject) => {
		let bodyStr = "";
		req.on("data", (chunk) => {
			bodyStr += chunk;
			if (bodyStr.length > maxBytes) {
				req.destroy();
				reject(/* @__PURE__ */ new Error("PAYLOAD_TOO_LARGE"));
			}
		});
		req.on("end", () => {
			try {
				resolve(JSON.parse(bodyStr || "{}"));
			} catch {
				reject(/* @__PURE__ */ new Error("INVALID_JSON"));
			}
		});
		req.on("error", (err) => reject(err));
	});
}
function setCorsHeaders(res) {
	res.setHeader("Access-Control-Allow-Origin", "*");
	res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
	res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-VF-Session");
}
function sendJson(res, statusCode, payload) {
	res.statusCode = statusCode;
	res.setHeader("Content-Type", "application/json");
	res.end(JSON.stringify(payload));
}
function getClientRateKey(req) {
	const sid = req.headers["x-vf-session"];
	if (typeof sid === "string" && sid.trim()) return sid.trim();
	return req.socket?.remoteAddress || "local";
}
function handleAIStatusRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	dotenv.config({
		path: projectRootEnv,
		override: true
	});
	const resolved = resolveServerAIConfig();
	sendJson(res, 200, {
		success: true,
		service: "Rebuild Unified AI Service",
		configured: resolved.configured,
		provider: resolved.config?.provider || "gemini",
		model: resolved.config?.modelName || "gemini-3.5-flash-lite",
		fallbackModels: resolved.config?.fallbackModels || [],
		timeoutMs: resolved.config?.timeoutMs || 75e3,
		setupMessage: resolved.setupMessage
	});
}
function handleAITestRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	dotenv.config({
		path: projectRootEnv,
		override: true
	});
	testAIConnection().then((result) => {
		sendJson(res, result.success ? 200 : 503, result);
	}).catch((err) => {
		sendJson(res, 500, {
			success: false,
			provider: "gemini",
			message: err instanceof Error ? err.message : "AI connection diagnostic failed."
		});
	});
}
function handleUnifiedAIExecuteRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED",
			message: "Use POST."
		});
		return;
	}
	readJsonBody(req, 65e5).then(async (body) => {
		loadLocalEnvIfPresent(false);
		const resolved = resolveServerAIConfig();
		if (!resolved.configured || !resolved.config) {
			sendJson(res, 400, {
				success: false,
				error: "MISSING_API_KEY",
				message: resolved.setupMessage
			});
			return;
		}
		const rl = checkAIRateLimit(getClientRateKey(req));
		if (!rl.allowed) {
			sendJson(res, 429, {
				success: false,
				error: "RATE_LIMITED",
				message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`
			});
			return;
		}
		const execReq = body;
		if (!execReq?.action) {
			sendJson(res, 400, {
				success: false,
				error: "INVALID_ACTION",
				message: "Specify an AI action to execute."
			});
			return;
		}
		try {
			sendJson(res, 200, await executeUnifiedAI(execReq, resolved.config));
		} catch (err) {
			const msg = err instanceof Error ? err.message : String(err);
			if (msg.startsWith("EMPTY_")) {
				sendJson(res, 400, {
					success: false,
					error: msg.split(":")[0],
					message: msg
				});
				return;
			}
			const mapped = buildFriendlyAIError(err, resolved.config.modelName);
			sendJson(res, 500, {
				success: false,
				error: mapped.code,
				message: mapped.message
			});
		}
	}).catch((err) => {
		sendJson(res, 400, {
			success: false,
			error: err.message === "PAYLOAD_TOO_LARGE" ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON",
			message: "Malformed or oversized AI payload."
		});
	});
}
function handleGenerateWebsiteRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method === "GET") {
		dotenv.config({
			path: projectRootEnv,
			override: true
		});
		const resolved = resolveServerAIConfig();
		sendJson(res, 200, {
			status: "ok",
			service: "Rebuild AI Website & Web App Generator",
			configured: resolved.configured,
			provider: resolved.config?.provider || "gemini",
			model: resolved.config?.modelName || "gemini-3.5-flash-lite",
			setupMessage: resolved.setupMessage
		});
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED",
			message: "Use POST."
		});
		return;
	}
	const rl = checkAIRateLimit(getClientRateKey(req));
	if (!rl.allowed) {
		sendJson(res, 429, {
			success: false,
			error: "RATE_LIMITED",
			message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`
		});
		return;
	}
	readJsonBody(req, 65e5).then(async (body) => {
		loadLocalEnvIfPresent(false);
		const resolved = resolveServerAIConfig();
		if (!resolved.configured || !resolved.config) {
			sendJson(res, 400, {
				success: false,
				error: "MISSING_API_KEY",
				message: resolved.setupMessage
			});
			return;
		}
		const genReq = body;
		const prompt = typeof genReq.prompt === "string" ? genReq.prompt.trim() : "";
		if (!prompt) {
			sendJson(res, 400, {
				success: false,
				error: "EMPTY_PROMPT",
				message: "Describe the website you want to build."
			});
			return;
		}
		try {
			sendJson(res, 200, {
				success: true,
				spec: await generateStructuredWebsite({
					...genReq,
					prompt
				}, resolved.config)
			});
		} catch (err) {
			console.error("[AI Generate Backend Error]:", err);
			const mapped = buildFriendlyGeminiError(err, resolved.config.modelName);
			sendJson(res, 500, {
				success: false,
				error: mapped.code,
				message: mapped.message
			});
		}
	}).catch((err) => {
		sendJson(res, 400, {
			success: false,
			error: err.message === "PAYLOAD_TOO_LARGE" ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON",
			message: err.message === "PAYLOAD_TOO_LARGE" ? "Reference image payload exceeds limit (max ~4.5 MB)." : "Malformed JSON request payload."
		});
	});
}
function handleEditWebsiteRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED",
			message: "Use POST."
		});
		return;
	}
	readJsonBody(req, 256e3).then(async (body) => {
		loadLocalEnvIfPresent(false);
		const resolved = resolveServerAIConfig();
		if (!resolved.configured || !resolved.config) {
			sendJson(res, 400, {
				success: false,
				error: "MISSING_API_KEY",
				message: resolved.setupMessage
			});
			return;
		}
		const rl = checkAIRateLimit(getClientRateKey(req));
		if (!rl.allowed) {
			sendJson(res, 429, {
				success: false,
				error: "RATE_LIMITED",
				message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`
			});
			return;
		}
		const editReq = body;
		const instruction = typeof editReq.instruction === "string" ? editReq.instruction.trim() : "";
		if (!instruction) {
			sendJson(res, 400, {
				success: false,
				error: "EMPTY_INSTRUCTION",
				message: "Enter an editing instruction for the AI assistant."
			});
			return;
		}
		try {
			sendJson(res, 200, await generateWebsiteEditProposal({
				...editReq,
				instruction
			}, resolved.config));
		} catch (err) {
			console.error("[AI Edit Backend Error]:", err);
			const mapped = buildFriendlyGeminiError(err, resolved.config.modelName);
			sendJson(res, 500, {
				success: false,
				error: mapped.code,
				message: mapped.message
			});
		}
	}).catch((err) => {
		sendJson(res, 400, {
			success: false,
			error: err.message === "PAYLOAD_TOO_LARGE" ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON",
			message: "Malformed or oversized AI edit payload."
		});
	});
}
function handleUrlImportRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED",
			message: "Use POST."
		});
		return;
	}
	readJsonBody(req, 64e3).then(async (body) => {
		loadLocalEnvIfPresent(false);
		const result = await importWebsiteFromUrl(typeof body.url === "string" ? body.url : "", {
			geminiApiKey: process.env.GEMINI_API_KEY?.trim(),
			geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"
		});
		sendJson(res, result.success ? 200 : result.status === "invalid_url" || result.status === "ssrf_blocked" ? 400 : 422, result);
	}).catch((err) => {
		sendJson(res, 400, {
			success: false,
			status: "invalid_url",
			message: err.message === "PAYLOAD_TOO_LARGE" ? "Request payload too large." : "Malformed JSON payload."
		});
	});
}
function handleReferenceImportRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED",
			message: "Use POST."
		});
		return;
	}
	readJsonBody(req, 65e5).then(async (body) => {
		loadLocalEnvIfPresent(false);
		sendJson(res, 200, await buildDesignFromReferenceCapture({
			title: typeof body.title === "string" ? body.title : void 0,
			sourceUrl: typeof body.sourceUrl === "string" ? body.sourceUrl : void 0,
			layoutType: body.layoutType === "institution" || body.layoutType === "commerce" || body.layoutType === "editorial" || body.layoutType === "saas" || body.layoutType === "social" ? body.layoutType : "saas",
			heroHeading: typeof body.heroHeading === "string" ? body.heroHeading : void 0,
			heroSubheading: typeof body.heroSubheading === "string" ? body.heroSubheading : void 0,
			navItems: Array.isArray(body.navItems) ? body.navItems.filter((n) => typeof n === "string") : void 0,
			primaryColor: typeof body.primaryColor === "string" ? body.primaryColor : void 0,
			accentColor: typeof body.accentColor === "string" ? body.accentColor : void 0,
			screenshotBase64: typeof body.screenshotBase64 === "string" ? body.screenshotBase64 : void 0,
			screenshotMimeType: typeof body.screenshotMimeType === "string" ? body.screenshotMimeType : void 0,
			geminiApiKey: process.env.GEMINI_API_KEY?.trim(),
			geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"
		}));
	}).catch((err) => {
		sendJson(res, 400, {
			success: false,
			status: "invalid_url",
			message: err.message === "PAYLOAD_TOO_LARGE" ? "Uploaded image is too large (max ~4.5 MB)." : "Malformed JSON payload."
		});
	});
}
function handleGenerateWebAppRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED",
			message: "Use POST."
		});
		return;
	}
	readJsonBody(req, 512e3).then(async (body) => {
		loadLocalEnvIfPresent(false);
		const resolved = resolveServerAIConfig();
		if (!resolved.configured || !resolved.config) {
			sendJson(res, 400, {
				success: false,
				error: "MISSING_API_KEY",
				message: resolved.setupMessage
			});
			return;
		}
		const rl = checkAIRateLimit(getClientRateKey(req));
		if (!rl.allowed) {
			sendJson(res, 429, {
				success: false,
				error: "RATE_LIMITED",
				message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`
			});
			return;
		}
		const genReq = body;
		const prompt = typeof genReq.prompt === "string" ? genReq.prompt.trim() : "";
		if (!prompt) {
			sendJson(res, 400, {
				success: false,
				error: "EMPTY_PROMPT",
				message: "Describe the web application you want to build."
			});
			return;
		}
		try {
			sendJson(res, 200, {
				success: true,
				spec: await generateFullStackWebApp({
					...genReq,
					prompt
				}, resolved.config)
			});
		} catch (err) {
			console.error("[AI WebApp Backend Error]:", err);
			const mapped = buildFriendlyAIError(err, resolved.config.modelName);
			sendJson(res, 500, {
				success: false,
				error: mapped.code,
				message: mapped.message
			});
		}
	}).catch(() => {
		sendJson(res, 400, {
			success: false,
			error: "INVALID_JSON",
			message: "Malformed request."
		});
	});
}
function handleCompileWebAppRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED"
		});
		return;
	}
	readJsonBody(req, 4e6).then(async (body) => {
		const files = Array.isArray(body.files) ? body.files : [];
		const title = typeof body.title === "string" ? body.title : "Rebuild App";
		const projectId = typeof body.projectId === "string" ? body.projectId : "default";
		const rawSession = req.headers["x-vf-session"];
		sendJson(res, 200, await compileWebAppToPreview({
			title,
			files,
			projectId,
			sessionHeader: Array.isArray(rawSession) ? rawSession[0] : rawSession
		}));
	}).catch((err) => {
		sendJson(res, 400, {
			success: false,
			diagnostics: [{
				file: "compiler",
				line: 1,
				column: 1,
				message: String(err?.message || err)
			}]
		});
	});
}
function handleUnifiedAIAssistRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED"
		});
		return;
	}
	readJsonBody(req, 25e5).then(async (body) => {
		loadLocalEnvIfPresent(false);
		const resolved = resolveServerAIConfig();
		if (!resolved.configured || !resolved.config) {
			sendJson(res, 400, {
				success: false,
				error: "MISSING_API_KEY",
				message: resolved.setupMessage
			});
			return;
		}
		const rl = checkAIRateLimit(getClientRateKey(req));
		if (!rl.allowed) {
			sendJson(res, 429, {
				success: false,
				error: "RATE_LIMITED",
				message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`
			});
			return;
		}
		const assistReq = body;
		const instruction = typeof assistReq.instruction === "string" ? assistReq.instruction.trim() : "";
		if (!instruction) {
			sendJson(res, 400, {
				success: false,
				error: "EMPTY_INSTRUCTION",
				message: "Enter an instruction for Rebuild AI."
			});
			return;
		}
		try {
			sendJson(res, 200, await runUnifiedAIAssist({
				...assistReq,
				instruction
			}, resolved.config));
		} catch (err) {
			const mapped = buildFriendlyAIError(err, resolved.config.modelName);
			sendJson(res, 500, {
				success: false,
				error: mapped.code,
				message: mapped.message
			});
		}
	}).catch(() => {
		sendJson(res, 400, {
			success: false,
			error: "INVALID_JSON",
			message: "Malformed payload."
		});
	});
}
function handleGenerateMobileRequest(req, res) {
	setCorsHeaders(res);
	if (req.method === "OPTIONS") {
		res.statusCode = 204;
		res.end();
		return;
	}
	if (req.method !== "POST") {
		sendJson(res, 405, {
			success: false,
			error: "METHOD_NOT_ALLOWED",
			message: "Use POST."
		});
		return;
	}
	readJsonBody(req, 512e3).then(async (body) => {
		loadLocalEnvIfPresent(false);
		const resolved = resolveServerAIConfig();
		if (!resolved.configured || !resolved.config) {
			sendJson(res, 400, {
				success: false,
				error: "MISSING_API_KEY",
				message: resolved.setupMessage
			});
			return;
		}
		const rl = checkAIRateLimit(getClientRateKey(req));
		if (!rl.allowed) {
			sendJson(res, 429, {
				success: false,
				error: "RATE_LIMITED",
				message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`
			});
			return;
		}
		const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
		if (!prompt) {
			sendJson(res, 400, {
				success: false,
				error: "EMPTY_PROMPT",
				message: "Describe the mobile app you want to generate."
			});
			return;
		}
		try {
			sendJson(res, 200, await executeUnifiedAI({
				action: "generate_mobile",
				instruction: prompt,
				mobileRequest: {
					prompt,
					appName: typeof body.appName === "string" ? body.appName : void 0,
					navigationPattern: body.navigationPattern === "stack" ? "stack" : "bottom-tabs"
				}
			}, resolved.config));
		} catch (err) {
			const mapped = buildFriendlyAIError(err, resolved.config.modelName);
			sendJson(res, 500, {
				success: false,
				error: mapped.code,
				message: mapped.message
			});
		}
	}).catch(() => {
		sendJson(res, 400, {
			success: false,
			error: "INVALID_JSON",
			message: "Malformed payload."
		});
	});
}
const API_ROUTE_TABLE = [
	["/api/ai/status", handleAIStatusRequest],
	["/api/ai-status", handleAIStatusRequest],
	["/api/ai/test", handleAITestRequest],
	["/api/ai/execute", handleUnifiedAIExecuteRequest],
	["/api/generate-website", handleGenerateWebsiteRequest],
	["/api/generate-webapp", handleGenerateWebAppRequest],
	["/api/generate-mobile", handleGenerateMobileRequest],
	["/api/webapp/compile", handleCompileWebAppRequest],
	["/api/ai-assist", handleUnifiedAIAssistRequest],
	["/api/edit-website", handleEditWebsiteRequest],
	["/api/import-url", handleUrlImportRequest],
	["/api/analyze-reference", handleReferenceImportRequest],
	["/api/backend", handleBackendRoute],
	["/api/deploy", handleDeployRoute]
];
function handleApiRequest(req, res) {
	const rawUrl = (req.url || "/").split("?")[0];
	for (const [prefix, handler] of API_ROUTE_TABLE) if (rawUrl === prefix || rawUrl.startsWith(`${prefix}/`)) {
		handler(req, res);
		return true;
	}
	return false;
}
//#endregion
//#region server/vercelHandler.ts
function normalizeVercelApiUrl(req) {
	const raw = req.url || "/";
	const parsed = new URL(raw, "http://localhost");
	const rewrittenPath = parsed.searchParams.get("__vf_api");
	if (rewrittenPath !== null) {
		parsed.searchParams.delete("__vf_api");
		const cleanSubPath = rewrittenPath.replace(/^\/+/, "");
		const remainingQs = parsed.searchParams.toString();
		req.url = `/api/${cleanSubPath}${remainingQs ? `?${remainingQs}` : ""}`;
	}
}
async function handler(req, res) {
	normalizeVercelApiUrl(req);
	await new Promise((resolve) => {
		let settled = false;
		const done = () => {
			if (!settled) {
				settled = true;
				resolve();
			}
		};
		res.once("finish", done);
		res.once("close", done);
		try {
			if (!handleApiRequest(req, res) && !res.writableEnded) {
				res.statusCode = 404;
				res.setHeader("Content-Type", "application/json; charset=utf-8");
				res.end(JSON.stringify({
					success: false,
					error: "NOT_FOUND",
					message: `No Rebuild API route matched ${req.url || "/"}.`
				}));
				done();
				return;
			}
			if (res.writableEnded) done();
		} catch (err) {
			if (!res.writableEnded) {
				res.statusCode = 500;
				res.setHeader("Content-Type", "application/json; charset=utf-8");
				res.end(JSON.stringify({
					success: false,
					error: "INTERNAL_SERVER_ERROR",
					message: err instanceof Error ? err.message : "Unexpected API error."
				}));
			}
			done();
		}
	});
}
//#endregion
export { handler as default };
