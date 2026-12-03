import { Type } from '@google/genai';
import type { VFElement, VFScreen } from '../src/types/componentModel.ts';
import {
  createGeminiClient,
  executeAIWithModelFallback,
  type AIProviderConfig,
} from './aiProvider.ts';

function parseProviderJson(text: string): Record<string, unknown> {
  const cleaned = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned || '{}') as Record<string, unknown>;
}

export interface MobileAppGenerationRequest {
  prompt: string;
  appName?: string;
  navigationPattern?: 'stack' | 'bottom-tabs';
}

export interface MobileAppSpec {
  title: string;
  description: string;
  navigationPattern: 'stack' | 'bottom-tabs';
  screens: VFScreen[];
}

export interface MobileScreenEditRequest {
  instruction: string;
  appName?: string;
  activeScreenName?: string;
  screens?: VFScreen[];
}

const VALID_MOBILE_TYPES = new Set([
  'Heading',
  'Text',
  'Button',
  'Image',
  'Card',
  'Input',
  'List',
  'Badge',
  'Navigation',
  'Divider',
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
        targetScreenName: { type: Type.STRING },
      },
    },
  },
  required: ['type', 'name'],
};

const MOBILE_SCREEN_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    name: { type: Type.STRING },
    backgroundColor: { type: Type.STRING },
    elements: {
      type: Type.ARRAY,
      items: MOBILE_ELEMENT_SCHEMA,
    },
  },
  required: ['name', 'elements'],
};

const MOBILE_APP_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    navigationPattern: { type: Type.STRING },
    screens: {
      type: Type.ARRAY,
      items: MOBILE_SCREEN_SCHEMA,
    },
  },
  required: ['title', 'screens'],
};

function normalizeMobileElements(raw: any[], screenIdx: number): VFElement[] {
  const list = Array.isArray(raw) ? raw : [];
  return list.slice(0, 12).map((el, elIdx) => {
    const rawType = String(el?.type || 'Card');
    const type = VALID_MOBILE_TYPES.has(rawType) ? rawType : 'Card';
    const props = el?.properties && typeof el.properties === 'object' ? el.properties : {};
    const cleanProps: Record<string, unknown> = {};
    for (const k of ['content', 'title', 'description', 'label', 'placeholder', 'variant']) {
      if (typeof props[k] === 'string' && props[k].trim()) {
        cleanProps[k] = props[k].trim();
      }
    }
    if (type === 'Heading' && !cleanProps.content) cleanProps.content = String(el?.name || 'Overview');
    if (type === 'Text' && !cleanProps.content) cleanProps.content = 'Editable mobile copy.';
    if (type === 'Button' && !cleanProps.label) cleanProps.label = String(el?.name || 'Continue');
    if (type === 'Navigation' && !cleanProps.label) cleanProps.label = 'Rebuild Mobile';
    if (type === 'Card') {
      if (!cleanProps.title) cleanProps.title = String(el?.name || 'Summary Card');
      if (!cleanProps.description) cleanProps.description = 'Tap or edit this mobile card.';
    }

    return {
      id: `mob-${screenIdx + 1}-${elIdx + 1}-${Math.random().toString(36).slice(2, 6)}`,
      type: type as VFElement['type'],
      name: String(el?.name || type),
      properties: cleanProps,
      styles:
        type === 'Heading'
          ? { fontSize: '22px', fontWeight: '700', margin: '12px 16px 4px', color: '#18181B' }
          : type === 'Navigation'
            ? {
                backgroundColor: '#FFFFFF',
                padding: '12px 16px',
                borderBottom: '1px solid #E4E4E7',
              }
            : { margin: '8px 16px' },
    };
  });
}

function normalizeMobileScreens(rawScreens: any[]): VFScreen[] {
  const arr = Array.isArray(rawScreens) ? rawScreens.slice(0, 6) : [];
  const normalized = arr.map((sc, idx) => ({
    id: `screen-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`,
    name: String(sc?.name || (idx === 0 ? 'Home' : `Screen ${idx + 1}`)).trim(),
    width: 390,
    height: 844,
    backgroundColor: /^#[0-9a-fA-F]{6}$/.test(String(sc?.backgroundColor || ''))
      ? String(sc.backgroundColor)
      : '#F8FAFC',
    elements: normalizeMobileElements(sc?.elements || [], idx),
  }));

  if (normalized.length === 0) {
    return [
      {
        id: 'screen-1',
        name: 'Home',
        width: 390,
        height: 844,
        backgroundColor: '#F8FAFC',
        elements: normalizeMobileElements(
          [
            { type: 'Navigation', name: 'Header', properties: { label: 'Home' } },
            { type: 'Heading', name: 'Title', properties: { content: 'Welcome' } },
            { type: 'Card', name: 'Overview', properties: { title: 'Quick Start', description: 'Ready to customize.' } },
          ],
          0
        ),
      },
    ];
  }

  return normalized;
}

export async function generateMobileAppWithGemini(
  req: MobileAppGenerationRequest,
  config: AIProviderConfig
): Promise<MobileAppSpec> {
  const ai = createGeminiClient(config.apiKey, config.timeoutMs);
  const promptText = `Design a multi-screen React Native / Expo mobile application for:
Prompt: "${req.prompt}"
App Name Hint: "${req.appName || 'Infer clean app name'}"
Navigation Pattern: "${req.navigationPattern || 'bottom-tabs'}"

Return 2 to 4 clean screens (e.g. Home, Explore/Records, Details, Profile).
Allowed element types ONLY: Navigation, Heading, Text, Card, Button, Input, List, Badge, Image, Divider.
Every screen should start with a Navigation bar and include structured interactive elements with authentic domain copy.`;

  const { result } = await executeAIWithModelFallback(
    config,
    '/api/generate-mobile',
    async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: promptText,
        config: {
          systemInstruction:
            'You are a senior mobile product architect designing structured Expo mobile app screens in JSON.',
          responseMimeType: 'application/json',
          responseSchema: MOBILE_APP_SCHEMA,
          temperature: 0.35,
        },
      });
      const parsed = parseProviderJson(response.text || '');
      const screens = normalizeMobileScreens(Array.isArray(parsed.screens) ? parsed.screens : []);
      const navPattern: 'stack' | 'bottom-tabs' =
        parsed.navigationPattern === 'stack' ? 'stack' : 'bottom-tabs';
      return {
        title: String(parsed.title || req.appName || 'Rebuild Mobile App').trim(),
        description: String(parsed.description || req.prompt).trim(),
        navigationPattern: navPattern,
        screens,
      };
    }
  );
  return result;
}

export async function editMobileScreenWithGemini(
  req: MobileScreenEditRequest,
  config: AIProviderConfig
): Promise<{ summary: string; screen: VFScreen }> {
  const ai = createGeminiClient(config.apiKey, config.timeoutMs);
  const existingNames = (req.screens || []).map((s) => s.name).join(', ') || 'Home';
  const promptText = `App: ${req.appName || 'Mobile App'}
Existing Screens: ${existingNames}
Active Screen: ${req.activeScreenName || 'Home'}
User Request: "${req.instruction}"

Generate ONE complete mobile screen (either a new screen or updated screen matching the request).
Allowed element types ONLY: Navigation, Heading, Text, Card, Button, Input, List, Badge, Image, Divider.`;

  const { result } = await executeAIWithModelFallback(
    config,
    '/api/ai/execute:edit_mobile_screen',
    async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: promptText,
        config: {
          systemInstruction:
            'Return strictly valid JSON for a single mobile screen in Rebuild Mobile Expo Studio.',
          responseMimeType: 'application/json',
          responseSchema: MOBILE_SCREEN_SCHEMA,
          temperature: 0.35,
        },
      });
      const parsed = parseProviderJson(response.text || '');
      const screens = normalizeMobileScreens([parsed]);
      return {
        summary: `Generated mobile screen "${screens[0].name}" with ${screens[0].elements.length} components.`,
        screen: screens[0],
      };
    }
  );
  return result;
}
