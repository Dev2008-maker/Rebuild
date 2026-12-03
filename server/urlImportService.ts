import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import {
  createGeminiClient,
  executeAIWithModelFallback,
  parseSafeJsonResponse,
  resolveServerAIConfig,
} from './aiProvider.ts';

const MAX_REDIRECTS = 3;
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 1_500_000; // 1.5 MB cap

export interface ExtractedSiteAnalysis {
  sourceUrl: string;
  hostname: string;
  title: string;
  description: string;
  navLinks: { label: string; url: string }[];
  heroHeading: string;
  heroSubheading: string;
  heroCta: string;
  sections: {
    heading: string;
    summary: string;
    items: string[];
  }[];
  colors: {
    background: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
  };
  fonts: string[];
  detectedLayout: 'institution' | 'commerce' | 'editorial' | 'saas' | 'social';
  warnings: string[];
}

export interface UrlImportResult {
  success: boolean;
  status: 'captured' | 'blocked' | 'invalid_url' | 'ssrf_blocked' | 'fetch_failed';
  message: string;
  analysis?: ExtractedSiteAnalysis;
  html?: string;
  css?: string;
  suggestedTitle?: string;
  allowManualFallback?: boolean;
}

/**
 * Checks whether an IPv4 address falls into any private, loopback, link-local,
 * CGNAT, documentation, or reserved range.
 */
function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8 "this network"
  if (a === 10) return true; // 10.0.0.0/8 RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 IETF protocol
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved (224.0.0.0/4+)
  return false;
}

/**
 * Checks whether an IPv6 address (including IPv4-mapped forms) is private/reserved.
 */
function isPrivateOrReservedIPv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().split('%')[0];
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fe80:') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
    return true; // fe80::/10 link-local
  }
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // fc00::/7 ULA
  if (ip.startsWith('ff')) return true; // multicast
  if (ip.startsWith('2001:db8:')) return true; // documentation

  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith('::ffff:')) {
    const rest = ip.slice('::ffff:'.length);
    if (net.isIPv4(rest)) {
      return isPrivateOrReservedIPv4(rest);
    }
    const hexGroups = rest.split(':');
    if (hexGroups.length === 2) {
      const hi = parseInt(hexGroups[0], 16);
      const lo = parseInt(hexGroups[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateOrReservedIPv4(ipv4);
      }
    }
    return true;
  }

  return false;
}

export function isPrivateOrReservedIP(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIPv4(ip);
  if (version === 6) return isPrivateOrReservedIPv6(ip);
  return true;
}

/**
 * Strictly validates HTTP/HTTPS URLs, blocks local/private hosts, and resolves DNS
 * to guarantee no private network / metadata IPs are targeted.
 */
export async function validateAndResolvePublicUrl(
  rawInput: string
): Promise<
  | { ok: true; url: URL; resolvedAddress: string; family: 4 | 6 }
  | { ok: false; status: 'invalid_url' | 'ssrf_blocked'; message: string }
> {
  const trimmed = (rawInput || '').trim();
  if (!trimmed || trimmed.length > 2048) {
    return { ok: false, status: 'invalid_url', message: 'Please enter a valid http:// or https:// website URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      status: 'invalid_url',
      message: 'Invalid URL format. Include the full protocol (for example, https://example.edu).',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      status: 'invalid_url',
      message: 'Only public HTTP and HTTPS URLs are permitted.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      status: 'invalid_url',
      message: 'URLs containing embedded credentials are not allowed.',
    };
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return {
      ok: false,
      status: 'ssrf_blocked',
      message: 'Custom non-web ports are blocked for security reasons. Use standard ports 80 or 443.',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa') ||
    /^(?:0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)
  ) {
    return {
      ok: false,
      status: 'ssrf_blocked',
      message: 'Localhost, internal, and private hostnames are blocked for security.',
    };
  }

  // If hostname is already an IP literal, verify directly
  const bareHost = host.replace(/^\[|\]$/g, '');
  if (net.isIP(bareHost)) {
    if (isPrivateOrReservedIP(bareHost)) {
      return {
        ok: false,
        status: 'ssrf_blocked',
        message: 'Private or reserved IP addresses cannot be accessed.',
      };
    }
    return {
      ok: true,
      url: parsed,
      resolvedAddress: bareHost,
      family: net.isIPv6(bareHost) ? 6 : 4,
    };
  }

  // Resolve DNS records and reject if ANY resolved IP is private/reserved
  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(bareHost, { all: true, verbatim: true });
  } catch {
    return {
      ok: false,
      status: 'invalid_url',
      message: `Could not resolve hostname "${bareHost}". Check the web address and try again.`,
    };
  }

  if (!records || records.length === 0) {
    return {
      ok: false,
      status: 'invalid_url',
      message: `No public DNS records found for "${bareHost}".`,
    };
  }

  for (const rec of records) {
    if (isPrivateOrReservedIP(rec.address)) {
      return {
        ok: false,
        status: 'ssrf_blocked',
        message: `Blocked connection to "${bareHost}" because it resolves to a private/reserved address.`,
      };
    }
  }

  // Prefer IPv4 when available to avoid IPv6 connect stalls on dual-stack hosts without IPv6 routing
  const preferred = records.find((rec) => rec.family === 4) || records[0];
  return {
    ok: true,
    url: parsed,
    resolvedAddress: preferred.address,
    family: preferred.family === 6 ? 6 : 4,
  };
}

/**
 * Fetches an HTML document connecting directly to the validated DNS IP address,
 * manually checking every redirect hop against SSRF rules.
 */
async function fetchHtmlSafely(
  initialUrl: string
): Promise<
  | { ok: true; finalUrl: URL; html: string }
  | { ok: false; status: 'invalid_url' | 'ssrf_blocked' | 'blocked' | 'fetch_failed'; message: string }
> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const check = await validateAndResolvePublicUrl(currentUrl);
    if (!check.ok) {
      return check;
    }

    const { url, resolvedAddress, family } = check;
    const isHttps = url.protocol === 'https:';
    const transport = isHttps ? https : http;

    const response = await new Promise<
      | { kind: 'redirect'; location: string }
      | { kind: 'blocked'; code: number; reason: string }
      | { kind: 'ok'; html: string }
      | { kind: 'err'; message: string }
    >((resolve) => {
      const req = transport.request(
        {
          host: resolvedAddress,
          port: url.port ? Number(url.port) : isHttps ? 443 : 80,
          path: `${url.pathname}${url.search}`,
          method: 'GET',
          servername: isHttps ? url.hostname : undefined,
          family,
          headers: {
            Host: url.host,
            'User-Agent': 'Rebuild-LayoutAnalyzer/1.0',
            Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
            'Accept-Language': 'en-US,en;q=0.8',
          },
          timeout: REQUEST_TIMEOUT_MS,
        },
        (res) => {
          const status = res.statusCode || 0;

          if (status >= 300 && status < 400 && res.headers.location) {
            res.resume();
            resolve({ kind: 'redirect', location: String(res.headers.location) });
            return;
          }

          if (status === 401 || status === 403 || status === 407 || status === 429) {
            res.resume();
            resolve({
              kind: 'blocked',
              code: status,
              reason: `Target website returned HTTP ${status} and restricts automated access.`,
            });
            return;
          }

          if (status >= 400) {
            res.resume();
            resolve({ kind: 'err', message: `Website returned HTTP status ${status}.` });
            return;
          }

          const contentType = String(res.headers['content-type'] || '').toLowerCase();
          if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
            res.resume();
            resolve({
              kind: 'err',
              message: `Unsupported content type "${contentType.split(';')[0]}". Only HTML pages can be analyzed.`,
            });
            return;
          }

          let total = 0;
          const chunks: Buffer[] = [];
          let finished = false;

          res.on('data', (chunk: Buffer) => {
            if (finished) return;
            total += chunk.length;
            if (total > MAX_HTML_BYTES) {
              finished = true;
              res.destroy();
              // Still analyze the captured head/top sections safely within cap
              resolve({ kind: 'ok', html: Buffer.concat(chunks).toString('utf8') });
              return;
            }
            chunks.push(chunk);
          });

          res.on('end', () => {
            if (finished) return;
            finished = true;
            resolve({ kind: 'ok', html: Buffer.concat(chunks).toString('utf8') });
          });

          res.on('error', (e) => {
            if (finished) return;
            finished = true;
            resolve({ kind: 'err', message: e.message || 'Network read error.' });
          });
        }
      );

      req.on('timeout', () => {
        req.destroy();
        resolve({ kind: 'err', message: 'Request timed out after 10 seconds.' });
      });

      req.on('error', (e) => {
        resolve({ kind: 'err', message: e.message || 'Failed to connect to remote host.' });
      });

      req.end();
    });

    if (response.kind === 'redirect') {
      try {
        currentUrl = new URL(response.location, url).toString();
      } catch {
        return { ok: false, status: 'invalid_url', message: 'Received an invalid redirect location.' };
      }
      continue;
    }

    if (response.kind === 'blocked') {
      return { ok: false, status: 'blocked', message: response.reason };
    }

    if (response.kind === 'err') {
      return { ok: false, status: 'fetch_failed', message: response.message };
    }

    return { ok: true, finalUrl: url, html: response.html };
  }

  return {
    ok: false,
    status: 'fetch_failed',
    message: 'Too many redirects while resolving the target URL.',
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '));
}

function sanitizeUnsafeHtml(raw: string): string {
  return raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<(object|embed|applet)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '#blocked:');
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function detectBlockedChallenge(html: string): string | null {
  const lower = html.toLowerCase();
  if (
    lower.includes('cf-browser-verification') ||
    lower.includes('challenge-platform') ||
    lower.includes('cf-turnstile') ||
    lower.includes('<title>just a moment...</title>') ||
    lower.includes('<title>attention required!</title>')
  ) {
    return 'This site uses an anti-bot verification challenge that Rebuild respects and does not bypass.';
  }
  if (
    (lower.includes('g-recaptcha') || lower.includes('h-captcha')) &&
    stripTags(html).length < 500
  ) {
    return 'This page is gated behind human verification or CAPTCHA protection.';
  }
  if (
    lower.includes('access denied') &&
    lower.includes('you don\'t have permission to access')
  ) {
    return 'Access to this site is restricted by its server policy.';
  }
  return null;
}

/**
 * Extracts typography, palette, navigation, hero, and section hierarchy
 * from sanitized HTML without executing remote JavaScript.
 */
function analyzeSanitizedHtml(rawHtml: string, finalUrl: URL): ExtractedSiteAnalysis {
  const cleaned = sanitizeUnsafeHtml(rawHtml);

  const titleMatch = cleaned.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch ? stripTags(titleMatch[1]) : finalUrl.hostname;
  const siteTitle = rawTitle.split(/\s[|\-–—]\s/)[0]?.trim().slice(0, 64) || finalUrl.hostname;

  const descMatch =
    cleaned.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    cleaned.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  const description = descMatch
    ? decodeHtmlEntities(descMatch[1]).slice(0, 220)
    : `Editable layout inspired by the structure and visual rhythm of ${finalUrl.hostname}.`;

  // Extract navigation links from <nav> or <header>
  const navRegionMatch = cleaned.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/i) || cleaned.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i);
  const navLinks: { label: string; url: string }[] = [];
  if (navRegionMatch) {
    const linkMatches = navRegionMatch[1].matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi);
    const seen = new Set<string>();
    for (const m of linkMatches) {
      const label = stripTags(m[2]).slice(0, 28);
      if (label && label.length >= 2 && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        navLinks.push({ label, url: '#section-' + (navLinks.length + 1) });
      }
      if (navLinks.length >= 6) break;
    }
  }
  if (navLinks.length === 0) {
    navLinks.push(
      { label: 'Overview', url: '#section-1' },
      { label: 'Features', url: '#section-2' },
      { label: 'Contact', url: '#footer' }
    );
  }

  // Hero heading + copy
  const h1Match = cleaned.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const heroHeading =
    (h1Match ? stripTags(h1Match[1]).slice(0, 96) : '') || siteTitle;

  const pMatches = Array.from(cleaned.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi))
    .map((m) => stripTags(m[1]))
    .filter((t) => t.length >= 28 && t.length <= 240);
  const heroSubheading = pMatches[0] || description;

  // Section headings & content groups
  const h2Matches = Array.from(cleaned.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi))
    .map((m) => stripTags(m[1]))
    .filter((t) => t.length >= 3 && t.length <= 80);

  const uniqueHeadings: string[] = [];
  for (const h of h2Matches) {
    if (!uniqueHeadings.some((u) => u.toLowerCase() === h.toLowerCase())) {
      uniqueHeadings.push(h);
    }
    if (uniqueHeadings.length >= 8) break;
  }

  const sections: ExtractedSiteAnalysis['sections'] = [];
  if (uniqueHeadings.length > 0) {
    for (let i = 0; i < Math.min(3, Math.ceil(uniqueHeadings.length / 2)); i++) {
      const slice = uniqueHeadings.slice(i * 3, i * 3 + 3);
      sections.push({
        heading: slice[0] || `Section ${i + 1}`,
        summary: pMatches[i + 1] || 'Editable structured content section reconstructed from the analyzed page.',
        items: slice.length > 1 ? slice : ['Core Highlights', 'Structured Content', 'Responsive Layout'],
      });
    }
  } else {
    sections.push({
      heading: 'Key Highlights',
      summary: heroSubheading,
      items: ['Structured Navigation', 'Responsive Grid Layout', 'Customizable Typography'],
    });
  }

  // Color palette frequency extraction (ignoring pure black/white extremes for accents)
  const hexCounts = new Map<string, number>();
  for (const m of cleaned.matchAll(/#([0-9a-f]{6})\b/gi)) {
    const hex = `#${m[1].toUpperCase()}`;
    if (hex === '#FFFFFF' || hex === '#000000' || hex === '#FAFAFA') continue;
    hexCounts.set(hex, (hexCounts.get(hex) || 0) + 1);
  }
  const topColors = Array.from(hexCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

  const primary = topColors[0] || '#202636';
  const accent = topColors[1] || topColors[0] || '#6D28D9';

  // Detect font names
  const fontMatches = Array.from(cleaned.matchAll(/font-family\s*:\s*['"]?([a-zA-Z0-9\s-]+)['"]?/gi))
    .map((m) => m[1].trim())
    .filter((f) => !['inherit', 'sans-serif', 'serif', 'monospace', 'system-ui'].includes(f.toLowerCase()));
  const fonts = Array.from(new Set(fontMatches)).slice(0, 3);
  if (fonts.length === 0) fonts.push('Inter');

  // Archetype heuristic
  const corpus = `${rawTitle} ${description} ${uniqueHeadings.join(' ')}`.toLowerCase();
  let detectedLayout: ExtractedSiteAnalysis['detectedLayout'] = 'saas';
  if (/college|university|institute|admissions|departments|syllabus|faculty/.test(corpus)) {
    detectedLayout = 'institution';
  } else if (/shop|cart|price|buy|product|deal|store|checkout/.test(corpus)) {
    detectedLayout = 'commerce';
  } else if (/feed|followers|profile|community|stories|post/.test(corpus)) {
    detectedLayout = 'social';
  } else if (/journal|article|essay|blog|magazine|studio/.test(corpus)) {
    detectedLayout = 'editorial';
  }

  const warnings: string[] = [
    'Imported as an editable structural reconstruction (external scripts stripped; third-party brand images omitted for permission safety).',
  ];
  if (stripTags(cleaned).length < 180) {
    warnings.push(
      'The target page appears heavily client-rendered. Review or enrich sections inside Website Studio.'
    );
  }

  return {
    sourceUrl: finalUrl.toString(),
    hostname: finalUrl.hostname,
    title: siteTitle,
    description,
    navLinks,
    heroHeading,
    heroSubheading,
    heroCta: 'Explore More',
    sections,
    colors: {
      background: '#EEF1F6',
      surface: '#FFFFFF',
      primary: primary.startsWith('#') ? primary : '#202636',
      accent: accent.startsWith('#') ? accent : '#6D28D9',
      text: '#202636',
    },
    fonts,
    detectedLayout,
    warnings,
  };
}

/**
 * Generates clean, editable GrapesJS HTML & CSS from an ExtractedSiteAnalysis.
 */
export function buildEditableDesignFromAnalysis(analysis: ExtractedSiteAnalysis): {
  html: string;
  css: string;
} {
  const safeTitle = escapeHtml(analysis.title);
  const safeDesc = escapeHtml(analysis.heroSubheading);
  const safeHero = escapeHtml(analysis.heroHeading);
  const accent = /^#[0-9a-fA-F]{6}$/.test(analysis.colors.accent) ? analysis.colors.accent : '#6D28D9';
  const primary = /^#[0-9a-fA-F]{6}$/.test(analysis.colors.primary) ? analysis.colors.primary : '#202636';
  const fontPrimary = analysis.fonts[0] || 'Inter';

  const navHtml = analysis.navLinks
    .map((l) => `<a href="${escapeHtml(l.url)}" class="vfi-nav-link">${escapeHtml(l.label)}</a>`)
    .join('\n        ');

  const sectionHtml = analysis.sections
    .map((sec, idx) => {
      const cardsHtml = sec.items
        .map(
          (item, cIdx) => `
          <article class="vfi-card">
            <span class="vfi-card-index">0${cIdx + 1}</span>
            <h3>${escapeHtml(item)}</h3>
            <p>Customize this content block, replace imagery, or adjust layout properties directly inside Website Studio.</p>
          </article>`
        )
        .join('');
      return `
      <section id="section-${idx + 1}" class="vfi-section ${idx % 2 === 0 ? 'vfi-sec-white' : 'vfi-sec-tint'}">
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
    })
    .join('\n');

  const html = `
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
</body>`;

  const css = `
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
`;

  return { html, css };
}

/**
 * Optionally refines extracted DOM hierarchy via Gemini when GEMINI_API_KEY is available.
 * Never alters core functionality if AI is absent or rate-limited.
 */
async function enrichAnalysisWithAI(
  analysis: ExtractedSiteAnalysis,
  apiKey?: string,
  modelName = 'gemini-3.5-flash-lite'
): Promise<ExtractedSiteAnalysis> {
  const resolved = resolveServerAIConfig();
  const effectiveKey = apiKey || resolved.config?.apiKey;
  if (!effectiveKey || !resolved.config) return analysis;
  try {
    const ai = createGeminiClient(effectiveKey, 8000);
    const prompt = `Summarize this website structural snapshot into concise original placeholder section titles and descriptions. Keep JSON format:
{"heroHeading":"...","heroSubheading":"...","sections":[{"heading":"...","summary":"...","items":["...","...","..."]}]}
Input: Title="${analysis.title}", Description="${analysis.description}", Hero="${analysis.heroHeading}", Sections=${JSON.stringify(analysis.sections.slice(0, 3))}`;

    const { result: parsed } = await executeAIWithModelFallback(
      {
        ...resolved.config,
        apiKey: effectiveKey,
        modelName: modelName || resolved.config.modelName,
        timeoutMs: 8000,
      },
      '/api/import-url:enrich',
      async (model) => {
        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        });
        return parseSafeJsonResponse<Partial<ExtractedSiteAnalysis>>(res.text || '{}');
      }
    );
    return {
      ...analysis,
      heroHeading: parsed.heroHeading || analysis.heroHeading,
      heroSubheading: parsed.heroSubheading || analysis.heroSubheading,
      sections:
        Array.isArray(parsed.sections) && parsed.sections.length > 0
          ? parsed.sections.slice(0, 3)
          : analysis.sections,
    };
  } catch {
    return analysis;
  }
}

export async function importWebsiteFromUrl(
  rawUrl: string,
  options?: { geminiApiKey?: string; geminiModel?: string }
): Promise<UrlImportResult> {
  const fetchRes = await fetchHtmlSafely(rawUrl);
  if (!fetchRes.ok) {
    return {
      success: false,
      status: fetchRes.status,
      message: fetchRes.message,
      allowManualFallback: true,
    };
  }

  const blockReason = detectBlockedChallenge(fetchRes.html);
  if (blockReason) {
    return {
      success: false,
      status: 'blocked',
      message: blockReason,
      allowManualFallback: true,
    };
  }

  const baseAnalysis = analyzeSanitizedHtml(fetchRes.html, fetchRes.finalUrl);
  const refined = await enrichAnalysisWithAI(
    baseAnalysis,
    options?.geminiApiKey,
    options?.geminiModel
  );
  const { html, css } = buildEditableDesignFromAnalysis(refined);

  return {
    success: true,
    status: 'captured',
    message: `Analyzed layout structure from ${refined.hostname}. Review preview and customize in Website Studio.`,
    analysis: refined,
    html,
    css,
    suggestedTitle: `${refined.title} (Imported)`,
  };
}

/**
 * Generates an editable reconstruction from an uploaded screenshot and/or manual reference notes
 * when a target site blocks automated access or when designing directly from a visual reference.
 */
export async function buildDesignFromReferenceCapture(input: {
  title?: string;
  sourceUrl?: string;
  layoutType?: 'institution' | 'commerce' | 'editorial' | 'saas' | 'social';
  heroHeading?: string;
  heroSubheading?: string;
  navItems?: string[];
  primaryColor?: string;
  accentColor?: string;
  screenshotBase64?: string;
  screenshotMimeType?: string;
  geminiApiKey?: string;
  geminiModel?: string;
}): Promise<UrlImportResult> {
  const cleanTitle = (input.title || '').trim() || 'Reference Inspired Site';
  const layoutType = input.layoutType || 'saas';
  const hostname = (() => {
    try {
      return input.sourceUrl ? new URL(input.sourceUrl).hostname : 'visual-reference';
    } catch {
      return 'visual-reference';
    }
  })();

  let analysis: ExtractedSiteAnalysis = {
    sourceUrl: input.sourceUrl || '',
    hostname,
    title: cleanTitle,
    description:
      input.heroSubheading?.trim() ||
      `Original editable website reconstructed from reference architecture (${layoutType}).`,
    navLinks:
      input.navItems && input.navItems.length > 0
        ? input.navItems.slice(0, 6).map((label, i) => ({
            label: label.trim(),
            url: `#section-${i + 1}`,
          }))
        : [
            { label: 'Overview', url: '#section-1' },
            { label: 'Sections', url: '#section-2' },
            { label: 'Contact', url: '#footer' },
          ],
    heroHeading:
      input.heroHeading?.trim() ||
      (layoutType === 'institution'
        ? `${cleanTitle} — Academic Excellence & Admissions`
        : layoutType === 'commerce'
          ? `Shop Curated Collections at ${cleanTitle}`
          : `Welcome to ${cleanTitle}`),
    heroSubheading:
      input.heroSubheading?.trim() ||
      'Fully reconstructed into editable VisualForge blocks, colors, and responsive sections.',
    heroCta: layoutType === 'commerce' ? 'Shop Featured' : 'Get Started',
    sections: [
      {
        heading:
          layoutType === 'institution'
            ? 'Departments & Programs'
            : layoutType === 'commerce'
              ? 'Featured Collections & Deals'
              : 'Core Features & Offerings',
        summary: 'Generated from your uploaded reference layout and structured sections.',
        items:
          layoutType === 'institution'
            ? ['Computer Engineering', 'AI & Data Science', 'Admissions & Placements']
            : layoutType === 'commerce'
              ? ['Featured Bestsellers', 'Curated Categories', 'Cart & Fast Checkout']
              : ['Modular Layout', 'Responsive Grid', 'Clean Typography'],
      },
      {
        heading:
          layoutType === 'institution'
            ? 'Announcements & Campus Life'
            : 'Highlights & Next Steps',
        summary: 'Click any heading, paragraph, or card inside Website Studio to edit.',
        items: ['Structured Overview', 'Interactive Sections', 'Customizable Footer'],
      },
    ],
    colors: {
      background: '#EEF1F6',
      surface: '#FFFFFF',
      primary: /^#[0-9a-fA-F]{6}$/.test(input.primaryColor || '')
        ? (input.primaryColor as string)
        : '#202636',
      accent: /^#[0-9a-fA-F]{6}$/.test(input.accentColor || '')
        ? (input.accentColor as string)
        : '#6D28D9',
      text: '#202636',
    },
    fonts: ['Inter'],
    detectedLayout: layoutType,
    warnings: [
      'Constructed via reference capture workflow. Customize copy and insert authorized imagery in Website Studio.',
    ],
  };

  // Optional Gemini Vision screenshot layout inference if API key + valid image payload are provided
  const resolvedVision = resolveServerAIConfig();
  const visionKey = input.geminiApiKey || resolvedVision.config?.apiKey;
  if (
    visionKey &&
    input.screenshotBase64 &&
    input.screenshotMimeType &&
    /^image\/(png|jpeg|webp)$/i.test(input.screenshotMimeType) &&
    input.screenshotBase64.length < 4_500_000
  ) {
    try {
      const ai = createGeminiClient(visionKey, 20_000);
      const { result: parsed } = await executeAIWithModelFallback(
        {
          provider: 'gemini',
          apiKey: visionKey,
          modelName: input.geminiModel || resolvedVision.config?.modelName || 'gemini-3.5-flash-lite',
          fallbackModels: resolvedVision.config?.fallbackModels,
          timeoutMs: 20_000,
        },
        '/api/analyze-reference:vision',
        async (model) => {
          const res = await ai.models.generateContent({
            model,
            contents: [
              {
                inlineData: {
                  mimeType: input.screenshotMimeType!,
                  data: input.screenshotBase64!,
                },
              },
              {
                text: `Analyze the layout structure, visual hierarchy, and color mood of this website screenshot. Do NOT copy trademarked brand names or proprietary slogans; generate original inspired section headings instead. Output JSON: {"title":"...","heroHeading":"...","heroSubheading":"...","navLinks":["..."],"sections":[{"heading":"...","summary":"...","items":["...","...","..."]}]}`,
              },
            ],
            config: {
              responseMimeType: 'application/json',
              temperature: 0.25,
            },
          });
          return parseSafeJsonResponse<{
            title?: string;
            heroHeading?: string;
            heroSubheading?: string;
            navLinks?: string[];
            sections?: ExtractedSiteAnalysis['sections'];
          }>(res.text || '{}');
        }
      );
      if (parsed.heroHeading) analysis.heroHeading = parsed.heroHeading;
      if (parsed.heroSubheading) analysis.heroSubheading = parsed.heroSubheading;
      if (Array.isArray(parsed.navLinks) && parsed.navLinks.length > 0) {
        analysis.navLinks = parsed.navLinks.slice(0, 6).map((label, i) => ({
          label,
          url: `#section-${i + 1}`,
        }));
      }
      if (Array.isArray(parsed.sections) && parsed.sections.length > 0) {
        analysis.sections = parsed.sections.slice(0, 3);
      }
      if (parsed.title && !input.title) analysis.title = parsed.title;
    } catch {
      // Deterministic reference layout remains ready
    }
  }

  const { html, css } = buildEditableDesignFromAnalysis(analysis);
  return {
    success: true,
    status: 'captured',
    message: 'Reconstructed editable website from your visual reference.',
    analysis,
    html,
    css,
    suggestedTitle: cleanTitle,
  };
}
