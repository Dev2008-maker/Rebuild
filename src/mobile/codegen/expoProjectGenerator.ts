import type { MobileAppProject, VFScreen } from '../../types/componentModel';
import type { ExpoProjectBundle, GeneratedFile } from './types';
import { generateScreenCode, getScreenComponentName } from './screenGenerator';

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'visualforge-mobile-app'
  );
}

/**
 * Compiles a MobileAppProject into a complete, runnable React Native / Expo project.
 */
export function generateExpoProject(project: MobileAppProject): ExpoProjectBundle {
  const projectName = project.name && project.name.trim() ? project.name.trim() : 'VisualForge Mobile App';
  const slug = slugify(projectName);
  const files: GeneratedFile[] = [];

  // Fallback if project has no screens
  const screens: VFScreen[] =
    project.screens && project.screens.length > 0
      ? project.screens
      : [
          {
            id: 'screen-fallback-home',
            name: 'Home',
            backgroundColor: '#FFFFFF',
            elements: [
              {
                id: 'fallback-title',
                type: 'Heading',
                name: 'Welcome Heading',
                properties: { content: 'Welcome to your Mobile App' },
                styles: { fontSize: '24px', fontWeight: '800', margin: '24px 16px 8px' },
              },
              {
                id: 'fallback-card',
                type: 'Card',
                name: 'Getting Started Card',
                properties: {
                  title: 'Your Rebuild Mobile App',
                  description:
                    'This screen was generated from your blank design canvas. You can edit screens in Rebuild Mobile Expo Studio and export anytime.',
                },
                styles: { margin: '8px 16px' },
              },
            ],
          },
        ];

  // Map screen IDs to unique generated component names
  const screenIdToNameMap = new Map<string, string>();
  const usedNames = new Set<string>();

  screens.forEach((screen, index) => {
    const baseName = getScreenComponentName(screen.name || `Screen${index + 1}`, index);
    let compName = baseName;
    let counter = 2;
    while (usedNames.has(compName)) {
      compName = `${baseName}_${counter++}`;
    }
    usedNames.add(compName);
    screenIdToNameMap.set(screen.id, compName);
  });

  // 1. Generate individual screen files
  const screenComponents: { name: string; title: string; fileName: string }[] = [];

  screens.forEach((screen, index) => {
    const targetCompName = screenIdToNameMap.get(screen.id)!;
    const { componentName, fileName, code } = generateScreenCode(screen, index, screenIdToNameMap, targetCompName);
    screenComponents.push({
      name: componentName,
      title: screen.name || componentName,
      fileName,
    });
    files.push({
      path: `src/screens/${fileName}`,
      content: code,
    });
  });

  // 2. Generate Navigation Types (src/types/navigation.ts)
  const navParamEntries = screenComponents.map((sc) => `  ${sc.name}: undefined;`).join('\n');
  const navigationTypesCode = `export type RootStackParamList = {
${navParamEntries}
};

export interface ScreenNavProps {
  navigation: {
    navigate: (screenName: keyof RootStackParamList | string) => void;
    goBack: () => void;
    canGoBack: () => boolean;
  };
}
`;
  files.push({
    path: 'src/types/navigation.ts',
    content: navigationTypesCode,
  });

  // 2b. Shared Theme & Reusable Components & Assets Manifest
  const themeCode = `export const APP_THEME = {
  colors: {
    primary: '#6D28D9',
    background: '#FFFFFF',
    surface: '#FAFAFA',
    text: '#18181B',
    textMuted: '#71717A',
    border: '#E4E4E7',
  },
  spacing: {
    sm: 8,
    md: 16,
    lg: 24,
  },
  radius: {
    md: 12,
    lg: 16,
  },
} as const;
`;
  files.push({ path: 'src/styles/theme.ts', content: themeCode });

  const formBannerCode = `import React from 'react';
import { View, Text, Pressable } from 'react-native';

export default function FormStatusBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  if (!message) return null;
  return (
    <Pressable
      onPress={onDismiss}
      style={{
        marginHorizontal: 16,
        marginBottom: 10,
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#ECFDF5',
        borderWidth: 1,
        borderColor: '#10B981',
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: '#065F46', fontSize: 13, fontWeight: '600' }}>{message}</Text>
        <Text style={{ color: '#065F46', fontSize: 11 }}>Dismiss</Text>
      </View>
    </Pressable>
  );
}
`;
  files.push({ path: 'src/components/FormStatusBanner.tsx', content: formBannerCode });

  files.push({
    path: 'src/assets/manifest.json',
    content: JSON.stringify(
      {
        projectName,
        navigationPattern: project.navigationPattern || 'stack',
        screensCount: screens.length,
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    ),
  });

  // 3. Generate App.tsx (Stack Navigator or Bottom Tabs based on project.navigationPattern)
  const screenImports = screenComponents
    .map((sc) => `import ${sc.name} from './src/screens/${sc.name}';`)
    .join('\n');

  const homeScreenId =
    (project.initialScreenId && screenIdToNameMap.has(project.initialScreenId)
      ? project.initialScreenId
      : project.activeScreenId && screenIdToNameMap.has(project.activeScreenId)
      ? project.activeScreenId
      : screens[0]?.id);
  const initialRouteName =
    (homeScreenId && screenIdToNameMap.get(homeScreenId)) || screenComponents[0]?.name || 'HomeScreen';

  const useBottomTabs = project.navigationPattern === 'bottom-tabs' && screenComponents.length > 1;

  const navigatorSetup = useBottomTabs
    ? `import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';\nconst Tab = createBottomTabNavigator<RootStackParamList>();`
    : `import { createNativeStackNavigator } from '@react-navigation/native-stack';\nconst Stack = createNativeStackNavigator<RootStackParamList>();`;

  const navScreensJSX = useBottomTabs
    ? screenComponents
        .map(
          (sc) =>
            `        <Tab.Screen\n          name="${sc.name}"\n          component={${sc.name}}\n          options={{ title: '${sc.title.replace(/'/g, "\\'")}', headerShown: false }}\n        />`
        )
        .join('\n')
    : screenComponents
        .map(
          (sc) =>
            `        <Stack.Screen\n          name="${sc.name}"\n          component={${sc.name}}\n          options={{ title: '${sc.title.replace(/'/g, "\\'")}', headerShown: false }}\n        />`
        )
        .join('\n');

  const appTsxCode = `import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
${navigatorSetup}
import type { RootStackParamList } from './src/types/navigation';

${screenImports}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        ${useBottomTabs ? `<Tab.Navigator initialRouteName="${initialRouteName}">\n${navScreensJSX}\n        </Tab.Navigator>` : `<Stack.Navigator initialRouteName="${initialRouteName}">\n${navScreensJSX}\n        </Stack.Navigator>`}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
`;
  files.push({
    path: 'App.tsx',
    content: appTsxCode,
  });

  // 4. package.json
  const packageJson = {
    name: slug,
    version: '1.0.0',
    scripts: {
      start: 'expo start',
      android: 'expo start --android',
      ios: 'expo start --ios',
      web: 'expo start --web',
    },
    dependencies: {
      expo: '~52.0.0',
      'expo-status-bar': '~2.0.0',
      react: '18.3.1',
      'react-native': '0.76.6',
      '@react-navigation/native': '^7.0.14',
      '@react-navigation/native-stack': '^7.2.0',
      ...(useBottomTabs ? { '@react-navigation/bottom-tabs': '^7.2.0' } : {}),
      'react-native-screens': '~4.4.0',
      'react-native-safe-area-context': '4.12.0',
    },
    devDependencies: {
      '@types/react': '~18.3.12',
      typescript: '^5.3.3',
    },
    private: true,
  };
  files.push({
    path: 'package.json',
    content: JSON.stringify(packageJson, null, 2),
  });

  // 4b. EAS Build Ready Configuration (for future native APK/AAB/IPA cloud builds via Expo EAS)
  const easJson = {
    cli: {
      version: '>= 12.0.0',
    },
    build: {
      development: {
        developmentClient: true,
        distribution: 'internal',
      },
      preview: {
        distribution: 'internal',
        android: {
          buildType: 'apk',
        },
      },
      production: {
        autoIncrement: true,
      },
    },
  };
  files.push({
    path: 'eas.json',
    content: JSON.stringify(easJson, null, 2),
  });

  // 5. app.json
  const appJson = {
    expo: {
      name: projectName,
      slug,
      version: '1.0.0',
      orientation: 'portrait',
      userInterfaceStyle: 'light',
      newArchEnabled: true,
      ios: {
        supportsTablet: true,
      },
      android: {
        adaptiveIcon: {
          backgroundColor: '#ffffff',
        },
      },
      web: {
        bundler: 'metro',
      },
    },
  };
  files.push({
    path: 'app.json',
    content: JSON.stringify(appJson, null, 2),
  });

  // 6. tsconfig.json
  const tsconfig = {
    extends: 'expo/tsconfig.base',
    compilerOptions: {
      strict: true,
    },
  };
  files.push({
    path: 'tsconfig.json',
    content: JSON.stringify(tsconfig, null, 2),
  });

  // 7. .gitignore
  const gitignore = `node_modules/
.expo/
dist/
npm-debug.*
*.jks
*.p8
*.p12
*.key
*.mobileprovision
*.orig.*
web-build/
`;
  files.push({
    path: '.gitignore',
    content: gitignore,
  });

  // 8. README.md
  let totalComponentCount = 0;
  screens.forEach((s) => {
    totalComponentCount += s.elements.length;
  });

  const readme = `# ${projectName}

Generated automatically by **Rebuild App Studio**.

This is a standalone, ready-to-run **React Native & Expo** mobile application with native screen navigation.

---

## 📱 Screens Included (${screens.length})

${screens.map((s, idx) => `- **${s.name || `Screen ${idx + 1}`}**: ${s.elements.length} component${s.elements.length === 1 ? '' : 's'} (${s.elements.map((e) => e.type).join(', ') || 'Empty'})`).join('\n')}

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js (version 18 or 20 LTS)** installed on your computer: [https://nodejs.org/](https://nodejs.org/)
- **Expo Go App** installed on your mobile phone:
  - [Android Expo Go on Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)
  - [iOS Expo Go on Apple App Store](https://apps.apple.com/app/expo-go/id982107779)

### 2. Install Dependencies
Extract this ZIP file, open your terminal in the extracted folder, and run:

\`\`\`bash
npm install
\`\`\`

### 3. Start the Development Server
Run:

\`\`\`bash
npx expo start
\`\`\`

### 4. Open and Test on Device
- **Android:** Open the Expo Go app and tap **Scan QR Code** to scan the QR code printed in your terminal.
- **iOS:** Open the default Camera app and scan the QR code, then tap the prompt to open in Expo Go.
- **Web Browser:** Press \`w\` in the terminal to preview in your web browser.
- **Android Emulator:** Press \`a\` (requires Android Studio).
- **iOS Simulator:** Press \`i\` (requires macOS and Xcode).

---

## 🏗️ Project Architecture

\`\`\`
├── App.tsx                     # Main navigation container with SafeAreaProvider & Stack.Navigator
├── app.json                    # Expo project configuration
├── package.json                # Project dependencies (Expo SDK 52, React Native 0.76)
├── tsconfig.json               # TypeScript configuration
└── src/
    ├── screens/                # Individual native screen components
${screenComponents.map((sc) => `    │   └── ${sc.fileName}`).join('\n')}
    └── types/
        └── navigation.ts       # Type-safe navigation parameters (RootStackParamList)
\`\`\`

---

## 💡 Customization & Extension

- **Screen Styles:** Each screen in \`src/screens/\` uses native \`StyleSheet.create\`. You can customize colors, fonts, margins, and layouts directly.
- **Adding Logic & APIs:** Use standard React hooks (\`useState\`, \`useEffect\`, \`fetch\` / \`axios\`) inside any screen component.
- **Navigation:** Connect buttons or actions between screens using \`navigation.navigate('ScreenName')\`.
`;
  files.push({
    path: 'README.md',
    content: readme,
  });

  return {
    projectName,
    slug,
    files,
    summary: {
      screenCount: screens.length,
      componentCount: totalComponentCount,
    },
  };
}
