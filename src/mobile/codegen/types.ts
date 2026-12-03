export interface ValidationIssue {
  type: 'error' | 'warning';
  message: string;
  screenId?: string;
  screenName?: string;
  elementId?: string;
}

export interface ValidationResult {
  isValid: boolean;
  issues: ValidationIssue[];
  screenCount: number;
  elementCount: number;
  unsupportedCount: number;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface ExpoProjectBundle {
  projectName: string;
  slug: string;
  files: GeneratedFile[];
  summary: {
    screenCount: number;
    componentCount: number;
  };
}
