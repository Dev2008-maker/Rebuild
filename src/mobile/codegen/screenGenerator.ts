import type { VFScreen } from '../../types/componentModel';
import { generateElementJSX, generateStyleSheetDeclaration } from './componentGenerators';

export function getScreenComponentName(screenName: string, index: number): string {
  const clean = screenName.replace(/[^a-zA-Z0-9]/g, '');
  if (!clean || /^[0-9]/.test(clean)) {
    return `Screen${index + 1}`;
  }
  return clean.endsWith('Screen') ? clean : `${clean}Screen`;
}

/**
 * Generates the complete TypeScript React Native source code for a single screen file.
 */
export function generateScreenCode(
  screen: VFScreen,
  screenIndex: number,
  screenIdToNameMap: Map<string, string>,
  customComponentName?: string
): { componentName: string; fileName: string; code: string } {
  const componentName = customComponentName || screenIdToNameMap.get(screen.id) || getScreenComponentName(screen.name || `Screen${screenIndex + 1}`, screenIndex);
  const fileName = `${componentName}.tsx`;

  const allStyles: Record<string, Record<string, unknown>> = {};
  const allImports = new Set<string>(['View', 'ScrollView', 'SafeAreaView', 'StyleSheet']);

  // Container style for screen
  allStyles['screen_container'] = {
    flex: 1,
    backgroundColor: screen.backgroundColor || '#FFFFFF',
  };
  allStyles['scroll_content'] = {
    paddingVertical: 12,
  };

  const elementsJSX: string[] = [];

  const elements = Array.isArray(screen.elements) ? screen.elements : [];
  elements.forEach((el) => {
    const res = generateElementJSX(el, screenIdToNameMap, '        ');
    elementsJSX.push(res.jsx);
    Object.assign(allStyles, res.styles);
    res.requiredImports.forEach((imp) => allImports.add(imp));
  });

  const importsList = Array.from(allImports).sort().join(', ');

  const code = `import React from 'react';
import {
  ${importsList},
} from 'react-native';
import type { ScreenNavProps } from '../types/navigation';
import FormStatusBanner from '../components/FormStatusBanner';

export default function ${componentName}({ navigation }: ScreenNavProps) {
  const [formValues, setFormValues] = React.useState<Record<string, string>>({});
  const [toggleValues, setToggleValues] = React.useState<Record<string, boolean>>({});
  const [submitNotice, setSubmitNotice] = React.useState<string | null>(null);

  return (
    <SafeAreaView style={styles.screen_container}>
      <ScrollView contentContainerStyle={styles.scroll_content} showsVerticalScrollIndicator={false}>
        <FormStatusBanner message={submitNotice} onDismiss={() => setSubmitNotice(null)} />
${elementsJSX.length > 0 ? elementsJSX.join('\n\n') : '        <View style={{ padding: 24, alignItems: \'center\' }}><Text style={{ color: \'#71717A\' }}>Empty screen</Text></View>'}
      </ScrollView>
    </SafeAreaView>
  );
}

${generateStyleSheetDeclaration(allStyles)}
`;

  return {
    componentName,
    fileName,
    code,
  };
}
