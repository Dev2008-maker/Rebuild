import type { AIEditRequest, AIGenerationRequest } from '../src/types/aiWebsite.ts';
import type { WebAppGenerationRequest } from '../src/types/webApp.ts';
import type { AIProviderConfig } from './aiProvider.ts';
import {
  generateStructuredWebsite,
  generateWebsiteEditProposal,
} from './aiWebsiteService.ts';
import {
  generateFullStackWebApp,
  runUnifiedAIAssist,
  type UnifiedAIAssistRequest,
} from './aiAppService.ts';

import {
  editMobileScreenWithGemini,
  generateMobileAppWithGemini,
  type MobileAppGenerationRequest,
  type MobileScreenEditRequest,
} from './aiMobileService.ts';

export type UnifiedAIAction =
  | 'generate_website'
  | 'generate_webapp'
  | 'generate_mobile'
  | 'edit_mobile_screen'
  | 'generate_component'
  | 'generate_page'
  | 'generate_section'
  | 'write_content'
  | 'redesign_website'
  | 'edit_element'
  | 'edit_app_feature'
  | 'generate_code'
  | 'explain_code'
  | 'debug_code'
  | 'improve_responsive'
  | 'generate_backend_schema'
  | 'generate_api'
  | 'generate_form'
  | 'seo_assist';

export interface UnifiedAIExecutionRequest {
  action: UnifiedAIAction;
  instruction?: string;
  projectId?: string;
  projectName?: string;
  websiteRequest?: AIGenerationRequest;
  webappRequest?: WebAppGenerationRequest;
  mobileRequest?: MobileAppGenerationRequest;
  mobileEditRequest?: MobileScreenEditRequest;
  editRequest?: AIEditRequest;
  assistRequest?: Omit<UnifiedAIAssistRequest, 'capability'>;
}

/**
 * Centralized AI Orchestration Service.
 * Every AI workflow routes through this orchestrator -> configured provider adapter (Gemini)
 * -> schema & compiler validation -> normalized response for the unified project editor.
 */
export async function executeUnifiedAI(
  req: UnifiedAIExecutionRequest,
  config: AIProviderConfig
): Promise<Record<string, unknown>> {
  const action = req.action;

  if (action === 'generate_website') {
    const webReq = req.websiteRequest;
    const prompt = webReq?.prompt?.trim() || req.instruction?.trim() || '';
    if (!prompt) throw new Error('EMPTY_PROMPT: Describe the website to generate.');
    const spec = await generateStructuredWebsite(
      { ...(webReq || { type: 'business', theme: 'light', prompt }), prompt },
      config
    );
    return { success: true, action, spec };
  }

  if (action === 'generate_webapp') {
    const appReq = req.webappRequest;
    const prompt = appReq?.prompt?.trim() || req.instruction?.trim() || '';
    if (!prompt) throw new Error('EMPTY_PROMPT: Describe the web application to generate.');
    const spec = await generateFullStackWebApp(
      { ...(appReq || { prompt }), prompt },
      config
    );
    return { success: true, action, spec };
  }

  if (action === 'generate_mobile') {
    const mobReq = req.mobileRequest;
    const prompt = mobReq?.prompt?.trim() || req.instruction?.trim() || '';
    if (!prompt) throw new Error('EMPTY_PROMPT: Describe the mobile application to generate.');
    const spec = await generateMobileAppWithGemini(
      { ...(mobReq || { prompt }), prompt },
      config
    );
    return { success: true, action, spec };
  }

  if (action === 'edit_mobile_screen') {
    const mobEdit = req.mobileEditRequest;
    const instruction = mobEdit?.instruction?.trim() || req.instruction?.trim() || '';
    if (!instruction) throw new Error('EMPTY_INSTRUCTION: Describe the mobile screen change.');
    const res = await editMobileScreenWithGemini(
      { ...(mobEdit || { instruction }), instruction },
      config
    );
    return { success: true, action, ...res };
  }

  // Visual element, page, section, redesign editing via structured GrapesJS edit proposal
  if (
    (action === 'edit_element' ||
      action === 'redesign_website' ||
      action === 'generate_section' ||
      action === 'generate_page' ||
      action === 'generate_form' ||
      action === 'generate_component') &&
    req.editRequest
  ) {
    const instr = req.editRequest.instruction?.trim() || req.instruction?.trim() || '';
    if (!instr) throw new Error('EMPTY_INSTRUCTION: Enter an AI instruction.');
    const contextualInstr =
      action === 'generate_page'
        ? `${instr} (Generate a complete structured section/page layout ready to insert as editable page content.)`
        : action === 'generate_form'
          ? `${instr} (Generate a clean accessible responsive HTML form with labelled inputs and submit button.)`
          : instr;
    const result = await generateWebsiteEditProposal(
      { ...req.editRequest, instruction: contextualInstr },
      config
    );
    return { ...result, action };
  }

  // Application code, feature development, debugging, schema, API, SEO, and content generation
  const baseAssist = req.assistRequest || {
    instruction: req.instruction || '',
    projectId: req.projectId,
    projectName: req.projectName,
  };
  const instruction = baseAssist.instruction?.trim() || req.instruction?.trim() || '';
  if (!instruction) throw new Error('EMPTY_INSTRUCTION: Enter an AI instruction.');

  const capabilityMap: Record<UnifiedAIAction, UnifiedAIAssistRequest['capability']> = {
    generate_website: 'website_content',
    generate_webapp: 'webapp_edit',
    generate_mobile: 'webapp_edit',
    edit_mobile_screen: 'webapp_edit',
    generate_component: req.editRequest ? 'website_content' : 'webapp_edit',
    generate_page: 'webapp_edit',
    generate_section: 'website_content',
    write_content: 'website_content',
    redesign_website: 'website_content',
    edit_element: 'website_content',
    edit_app_feature: 'webapp_edit',
    generate_code: 'webapp_edit',
    explain_code: 'webapp_debug',
    debug_code: 'webapp_debug',
    improve_responsive: baseAssist.files?.length ? 'webapp_edit' : 'website_content',
    generate_backend_schema: 'backend_schema',
    generate_api: 'backend_schema',
    generate_form: baseAssist.files?.length ? 'webapp_edit' : 'website_content',
    seo_assist: 'website_seo',
  };

  const augmentedInstruction =
    action === 'explain_code'
      ? `Explain the issue and provide a safe minimal fix only if needed: ${instruction}`
      : action === 'generate_api'
        ? `Design REST API endpoints and matching backend tables: ${instruction}`
        : action === 'improve_responsive'
          ? `Improve mobile, tablet, and desktop responsive layout without breaking structure: ${instruction}`
          : instruction;

  const res = await runUnifiedAIAssist(
    {
      ...baseAssist,
      capability: capabilityMap[action] || 'webapp_edit',
      instruction: augmentedInstruction,
    },
    config
  );
  return { ...res, action };
}
