import type { MobileAppProject, VFScreen, VFElement, ComponentType } from '../../types/componentModel';
import type { ValidationResult, ValidationIssue } from './types';

const KNOWN_COMPONENT_TYPES: Set<ComponentType> = new Set([
  // Basic
  'Text',
  'Heading',
  'Image',
  'Icon',
  'Button',
  'Divider',
  'Spacer',
  'Badge',
  'Avatar',
  // Layout
  'Container',
  'Row',
  'Column',
  'Grid',
  'ScrollView',
  'SafeArea',
  'Card',
  'ProductCard',
  // Forms
  'Input',
  'PasswordInput',
  'Checkbox',
  'Switch',
  'Radio',
  'SelectInput',
  'DatePicker',
  // Navigation
  'Navigation',
  'TopBar',
  'BackButton',
  'BottomNav',
  'TabBar',
  'Drawer',
  // App Elements
  'List',
  'SearchBar',
  'ProfileCard',
  'Notification',
  'ProgressBar',
  'Chart',
  'MediaCard',
]);

export function validateMobileProject(project: MobileAppProject): ValidationResult {
  const issues: ValidationIssue[] = [];
  let elementCount = 0;
  let unsupportedCount = 0;

  // Project Name
  if (!project.name || project.name.trim().length === 0) {
    issues.push({
      type: 'error',
      message: 'Project name is required.',
    });
  }

  // Screens Check
  if (!project.screens || !Array.isArray(project.screens) || project.screens.length === 0) {
    issues.push({
      type: 'error',
      message: 'Project must contain at least one screen.',
    });
    return {
      isValid: false,
      issues,
      screenCount: 0,
      elementCount: 0,
      unsupportedCount: 0,
    };
  }

  const screenIds = new Set(project.screens.map((s) => s.id));
  const screenNames = new Set<string>();

  // Validate each screen
  project.screens.forEach((screen: VFScreen, screenIndex: number) => {
    if (!screen.name || screen.name.trim().length === 0) {
      issues.push({
        type: 'warning',
        message: `Screen #${screenIndex + 1} has an empty name. Defaulting to "Screen ${screenIndex + 1}".`,
        screenId: screen.id,
      });
    } else {
      if (screenNames.has(screen.name.toLowerCase())) {
        issues.push({
          type: 'warning',
          message: `Screen name "${screen.name}" is duplicated. Screens will be given unique identifiers.`,
          screenId: screen.id,
          screenName: screen.name,
        });
      }
      screenNames.add(screen.name.toLowerCase());
    }

    if (!Array.isArray(screen.elements)) {
      issues.push({
        type: 'error',
        message: `Screen "${screen.name || screenIndex}" has an invalid component list.`,
        screenId: screen.id,
        screenName: screen.name,
      });
      return;
    }

    // Validate elements recursively
    function validateElement(el: VFElement) {
      elementCount++;

      if (!KNOWN_COMPONENT_TYPES.has(el.type)) {
        unsupportedCount++;
        issues.push({
          type: 'warning',
          message: `Component "${el.name || el.id}" has unsupported type "${el.type}". It will be rendered as a container fallback.`,
          screenId: screen.id,
          screenName: screen.name,
          elementId: el.id,
        });
      }

      // Check navigation target
      if (el.type === 'Button' && el.properties.action?.type === 'navigate') {
        const targetId = el.properties.action.targetScreenId;
        if (!targetId || !screenIds.has(targetId)) {
          issues.push({
            type: 'warning',
            message: `Button "${el.name}" targets a screen that no longer exists. It will default to an alert.`,
            screenId: screen.id,
            screenName: screen.name,
            elementId: el.id,
          });
        }
      }

      // Check image source
      if (el.type === 'Image') {
        const src = el.properties.src;
        if (!src || src.trim().length === 0) {
          issues.push({
            type: 'warning',
            message: `Image "${el.name}" has no source URL. A placeholder graphic will be used.`,
            screenId: screen.id,
            screenName: screen.name,
            elementId: el.id,
          });
        }
      }

      // Validate children
      if (el.children && Array.isArray(el.children)) {
        el.children.forEach(validateElement);
      }
    }

    screen.elements.forEach(validateElement);
  });

  const hasErrors = issues.some((i) => i.type === 'error');

  return {
    isValid: !hasErrors,
    issues,
    screenCount: project.screens.length,
    elementCount,
    unsupportedCount,
  };
}
