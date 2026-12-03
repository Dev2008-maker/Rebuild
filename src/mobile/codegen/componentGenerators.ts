import type { VFElement, ButtonAction } from '../../types/componentModel';
import { convertStylesToReactNative } from './styleConverter';

export interface GeneratedComponentResult {
  jsx: string;
  styles: Record<string, Record<string, unknown>>;
  requiredImports: Set<string>;
}

export function sanitizeIdentifier(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^([0-9])/, '_$1');
}

/** Formats a style object into a valid JavaScript / TypeScript code string for StyleSheet.create. */
function formatStyleObj(styleObj: Record<string, unknown>, indent = '    '): string {
  const entries = Object.entries(styleObj).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return '{}';

  const lines = entries.map(([key, val]) => {
    let formattedVal: string;
    if (typeof val === 'string') {
      formattedVal = `'${val.replace(/'/g, "\\'")}'`;
    } else if (typeof val === 'number' || typeof val === 'boolean') {
      formattedVal = String(val);
    } else {
      formattedVal = JSON.stringify(val);
    }
    return `${indent}  ${key}: ${formattedVal},`;
  });

  return `{\n${lines.join('\n')}\n${indent}}`;
}

/**
 * Resolves an action for an element to executable React Native code.
 */
function resolveActionCode(
  action: ButtonAction | undefined,
  fallbackUrl: string | undefined,
  defaultLabel: string,
  screenIdToNameMap: Map<string, string>,
  requiredImports: Set<string>
): string {
  const firstScreen = Array.from(screenIdToNameMap.values())[0] || 'HomeScreen';

  if (action) {
    if (action.type === 'back') {
      return `navigation.canGoBack() ? navigation.goBack() : navigation.navigate('${firstScreen}')`;
    }
    if (action.type === 'submit') {
      requiredImports.add('Alert');
      const msg = JSON.stringify(action.submitMessage || 'Form submitted successfully!');
      return `{ setSubmitNotice(${msg}); Alert.alert('Submitted', ${msg}); }`;
    }
    if (action.type === 'navigate' && action.targetScreenId) {
      const targetName = screenIdToNameMap.get(action.targetScreenId);
      if (targetName) {
        return `navigation.navigate('${targetName}')`;
      }
      requiredImports.add('Alert');
      return `Alert.alert('Notice', 'Destination screen was not found.')`;
    }
    if (action.type === 'alert') {
      requiredImports.add('Alert');
      const title = JSON.stringify(defaultLabel || 'Notification');
      const msg = JSON.stringify(action.alertMessage || 'Action triggered!');
      return `Alert.alert(${title}, ${msg})`;
    }
    if (action.type === 'link' && action.url) {
      requiredImports.add('Linking');
      return `Linking.openURL(${JSON.stringify(action.url)})`;
    }
    if (action.type === 'none') {
      return '';
    }
  }

  if (fallbackUrl && fallbackUrl !== '#') {
    requiredImports.add('Linking');
    return `Linking.openURL(${JSON.stringify(fallbackUrl)})`;
  }

  requiredImports.add('Alert');
  return `Alert.alert(${JSON.stringify(defaultLabel || 'Action')}, 'Button pressed')`;
}

/**
 * Generates React Native JSX and associated StyleSheet entries for a single VFElement.
 * Supports all 23 VisualForge component types natively without generic fallbacks.
 */
export function generateElementJSX(
  element: VFElement,
  screenIdToNameMap: Map<string, string>,
  indent = '        '
): GeneratedComponentResult {
  const { id, type, properties, styles, children } = element;
  const styleKey = `el_${sanitizeIdentifier(id)}`;
  const styleEntries: Record<string, Record<string, unknown>> = {};
  const requiredImports = new Set<string>();

  const baseRNStyles = convertStylesToReactNative(styles);

  switch (type) {
    // ─── BASIC ───────────────────────────────────────────────────────────────
    case 'Text': {
      requiredImports.add('Text');
      styleEntries[styleKey] = {
        fontSize: 15,
        color: '#18181B',
        marginHorizontal: 16,
        marginBottom: 8,
        ...baseRNStyles,
      };
      const textContent = properties.content || 'Text block';
      return {
        jsx: `${indent}<Text style={styles.${styleKey}}>{${JSON.stringify(textContent)}}</Text>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Heading': {
      requiredImports.add('Text');
      const level = properties.level || 1;
      const defaultFontSize = level === 1 ? 26 : level === 2 ? 22 : level === 3 ? 18 : 16;
      const defaultFontWeight = level === 1 ? '800' : level === 2 ? '700' : '600';

      styleEntries[styleKey] = {
        fontSize: defaultFontSize,
        fontWeight: defaultFontWeight,
        color: '#18181B',
        marginHorizontal: 16,
        marginTop: 12,
        marginBottom: 6,
        ...baseRNStyles,
      };
      const headingContent = properties.content || properties.text || 'Heading Title';
      return {
        jsx: `${indent}<Text style={styles.${styleKey}}>{${JSON.stringify(headingContent)}}</Text>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Button': {
      requiredImports.add('Pressable');
      requiredImports.add('Text');

      const label = properties.label || 'Button';
      const actionCode = resolveActionCode(properties.action, properties.url, label, screenIdToNameMap, requiredImports);
      const onPressHandler = actionCode ? ` onPress={() => ${actionCode}}` : '';

      styleEntries[styleKey] = {
        backgroundColor: '#6D28D9',
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 16,
        marginBottom: 12,
        ...baseRNStyles,
      };

      const textStyleKey = `${styleKey}_text`;
      styleEntries[textStyleKey] = {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
      };

      return {
        jsx: `${indent}<Pressable style={styles.${styleKey}}${onPressHandler}>\n${indent}  <Text style={styles.${textStyleKey}}>{${JSON.stringify(label)}}</Text>\n${indent}</Pressable>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'BackButton': {
      requiredImports.add('Pressable');
      requiredImports.add('Text');

      const label = properties.label || 'Back';
      let actionCode = '';
      if (properties.action && properties.action.type === 'navigate' && properties.action.targetScreenId) {
        actionCode = resolveActionCode(properties.action, undefined, label, screenIdToNameMap, requiredImports);
      } else {
        actionCode = 'navigation.canGoBack() ? navigation.goBack() : undefined';
      }

      styleEntries[styleKey] = {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        marginBottom: 8,
        alignSelf: 'flex-start',
        ...baseRNStyles,
      };

      const textStyleKey = `${styleKey}_text`;
      styleEntries[textStyleKey] = {
        color: '#6D28D9',
        fontSize: 14,
        fontWeight: '600',
      };

      return {
        jsx: `${indent}<Pressable style={styles.${styleKey}} onPress={() => { ${actionCode}; }}>\n${indent}  <Text style={styles.${textStyleKey}}>← {${JSON.stringify(label)}}</Text>\n${indent}</Pressable>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Divider': {
      requiredImports.add('View');
      styleEntries[styleKey] = {
        borderTopWidth: 1,
        borderTopColor: '#E4E4E7',
        marginHorizontal: 16,
        marginVertical: 12,
        ...baseRNStyles,
      };
      return {
        jsx: `${indent}<View style={styles.${styleKey}} />`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Spacer': {
      requiredImports.add('View');
      styleEntries[styleKey] = {
        height: 24,
        ...baseRNStyles,
      };
      return {
        jsx: `${indent}<View style={styles.${styleKey}} />`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Badge': {
      requiredImports.add('View');
      requiredImports.add('Text');

      const badgeText = properties.badge || properties.label || 'Badge';
      const wrapperKey = `${styleKey}_wrap`;
      styleEntries[wrapperKey] = {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginBottom: 8,
      };

      styleEntries[styleKey] = {
        backgroundColor: '#FAF5FF',
        borderColor: '#EDE9FE',
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
        alignSelf: 'flex-start',
        ...baseRNStyles,
      };

      const textKey = `${styleKey}_text`;
      styleEntries[textKey] = {
        color: '#6D28D9',
        fontSize: 11,
        fontWeight: '600',
      };

      return {
        jsx: `${indent}<View style={styles.${wrapperKey}}>\n${indent}  <View style={styles.${styleKey}}>\n${indent}    <Text style={styles.${textKey}}>{${JSON.stringify(badgeText)}}</Text>\n${indent}  </View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Avatar': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Image');

      const name = properties.label || properties.name || 'Alex Chen';
      const subtitle = properties.subtitle;
      const initial = name.charAt(0).toUpperCase() || 'A';
      const src = properties.src || properties.imageUrl;

      styleEntries[styleKey] = {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginHorizontal: 16,
        marginVertical: 8,
        ...baseRNStyles,
      };

      const avatarCircleKey = `${styleKey}_circle`;
      styleEntries[avatarCircleKey] = {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#6D28D9',
        alignItems: 'center',
        justifyContent: 'center',
      };

      const nameKey = `${styleKey}_name`;
      styleEntries[nameKey] = {
        fontSize: 14,
        fontWeight: '700',
        color: '#18181B',
      };

      const subKey = `${styleKey}_sub`;
      styleEntries[subKey] = {
        fontSize: 12,
        color: '#71717A',
        marginTop: 2,
      };

      let avatarGraphic = `<View style={styles.${avatarCircleKey}}><Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 18 }}>${initial}</Text></View>`;
      if (src) {
        avatarGraphic = `<Image source={{ uri: ${JSON.stringify(src)} }} style={{ width: 48, height: 48, borderRadius: 24 }} resizeMode="cover" />`;
      }

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  ${avatarGraphic}\n${indent}  <View>\n${indent}    <Text style={styles.${nameKey}}>{${JSON.stringify(name)}}</Text>\n${subtitle ? `${indent}    <Text style={styles.${subKey}}>{${JSON.stringify(subtitle)}}</Text>\n` : ''}${indent}  </View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    // ─── LAYOUT ─────────────────────────────────────────────────────────────
    case 'Container': {
      requiredImports.add('View');
      styleEntries[styleKey] = {
        backgroundColor: '#F4F4F5',
        borderRadius: 12,
        padding: 16,
        marginHorizontal: 16,
        marginBottom: 16,
        minHeight: 60,
        ...baseRNStyles,
      };

      if (children && children.length > 0) {
        const childResults = children.map((c) => generateElementJSX(c, screenIdToNameMap, `${indent}  `));
        childResults.forEach((cr) => {
          Object.assign(styleEntries, cr.styles);
          cr.requiredImports.forEach((imp) => requiredImports.add(imp));
        });
        const innerJSX = childResults.map((cr) => cr.jsx).join('\n');
        return {
          jsx: `${indent}<View style={styles.${styleKey}}>\n${innerJSX}\n${indent}</View>`,
          styles: styleEntries,
          requiredImports,
        };
      }

      requiredImports.add('Text');
      const placeholderText = properties.content || 'Container area';
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={{ fontSize: 12, color: '#71717A' }}>{${JSON.stringify(placeholderText)}}</Text>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Card': {
      requiredImports.add('View');
      requiredImports.add('Text');

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderColor: '#E4E4E7',
        borderWidth: 1,
        borderRadius: 14,
        padding: 16,
        marginHorizontal: 16,
        marginBottom: 16,
        ...baseRNStyles,
      };

      const titleKey = `${styleKey}_title`;
      styleEntries[titleKey] = {
        fontSize: 15,
        fontWeight: '700',
        color: '#18181B',
        marginBottom: 4,
      };

      const descKey = `${styleKey}_desc`;
      styleEntries[descKey] = {
        fontSize: 13,
        color: '#71717A',
        lineHeight: 18,
      };

      const title = properties.title || 'Card Headline';
      const desc = properties.description || '';

      let childJSX = '';
      if (children && children.length > 0) {
        const childResults = children.map((c) => generateElementJSX(c, screenIdToNameMap, `${indent}  `));
        childResults.forEach((cr) => {
          Object.assign(styleEntries, cr.styles);
          cr.requiredImports.forEach((imp) => requiredImports.add(imp));
        });
        childJSX = '\n' + childResults.map((cr) => cr.jsx).join('\n');
      }

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={styles.${titleKey}}>{${JSON.stringify(title)}}</Text>${desc ? `\n${indent}  <Text style={styles.${descKey}}>{${JSON.stringify(desc)}}</Text>` : ''}${childJSX}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'ProductCard': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Image');
      requiredImports.add('Pressable');

      const title = properties.title || 'Product Item';
      const description = properties.description || '';
      const price = properties.price || '$29.99';
      const originalPrice = properties.originalPrice;
      const rating = properties.rating;
      const src = properties.src || properties.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600';

      const actionCode = resolveActionCode(properties.action, undefined, `Add ${title}`, screenIdToNameMap, requiredImports);
      const onPressHandler = actionCode ? ` onPress={() => ${actionCode}}` : '';

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderColor: '#E4E4E7',
        borderWidth: 1,
        borderRadius: 14,
        overflow: 'hidden',
        marginHorizontal: 16,
        marginBottom: 16,
        ...baseRNStyles,
      };

      const imgKey = `${styleKey}_img`;
      styleEntries[imgKey] = {
        width: '100%',
        height: 160,
      };

      const bodyKey = `${styleKey}_body`;
      styleEntries[bodyKey] = {
        padding: 14,
      };

      const titleKey = `${styleKey}_title`;
      styleEntries[titleKey] = {
        fontSize: 15,
        fontWeight: '700',
        color: '#18181B',
      };

      const descKey = `${styleKey}_desc`;
      styleEntries[descKey] = {
        fontSize: 12,
        color: '#71717A',
        marginTop: 4,
      };

      const priceRowKey = `${styleKey}_priceRow`;
      styleEntries[priceRowKey] = {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 8,
        marginTop: 8,
        marginBottom: 12,
      };

      const priceKey = `${styleKey}_price`;
      styleEntries[priceKey] = {
        fontSize: 16,
        fontWeight: '800',
        color: '#6D28D9',
      };

      const origPriceKey = `${styleKey}_origPrice`;
      styleEntries[origPriceKey] = {
        fontSize: 13,
        color: '#A1A1AA',
        textDecorationLine: 'line-through',
      };

      const btnKey = `${styleKey}_btn`;
      styleEntries[btnKey] = {
        backgroundColor: '#6D28D9',
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: 'center',
      };

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Image source={{ uri: ${JSON.stringify(src)} }} style={styles.${imgKey}} resizeMode="cover" />\n${indent}  <View style={styles.${bodyKey}}>\n${indent}    <Text style={styles.${titleKey}}>{${JSON.stringify(title)}}</Text>${description ? `\n${indent}    <Text style={styles.${descKey}}>{${JSON.stringify(description)}}</Text>` : ''}${rating ? `\n${indent}    <Text style={{ fontSize: 12, color: '#F59E0B', marginTop: 4 }}>★ ${rating}</Text>` : ''}\n${indent}    <View style={styles.${priceRowKey}}>\n${indent}      <Text style={styles.${priceKey}}>{${JSON.stringify(price)}}</Text>${originalPrice ? `\n${indent}      <Text style={styles.${origPriceKey}}>{${JSON.stringify(originalPrice)}}</Text>` : ''}\n${indent}    </View>\n${indent}    <Pressable style={styles.${btnKey}}${onPressHandler}>\n${indent}      <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 13 }}>Add to Cart</Text>\n${indent}    </Pressable>\n${indent}  </View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    // ─── FORMS ──────────────────────────────────────────────────────────────
    case 'Input': {
      requiredImports.add('TextInput');
      requiredImports.add('View');
      requiredImports.add('Text');

      const label = properties.label;
      const placeholder = properties.placeholder || 'Enter value...';

      const wrapperKey = `${styleKey}_wrap`;
      styleEntries[wrapperKey] = {
        marginHorizontal: 16,
        marginBottom: 12,
      };

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderColor: '#E4E4E7',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 14,
        color: '#18181B',
        ...baseRNStyles,
      };

      const labelKey = `${styleKey}_lbl`;
      styleEntries[labelKey] = {
        fontSize: 12,
        fontWeight: '600',
        color: '#18181B',
        marginBottom: 6,
      };

      return {
        jsx: `${indent}<View style={styles.${wrapperKey}}>${label ? `\n${indent}  <Text style={styles.${labelKey}}>{${JSON.stringify(label)}}</Text>` : ''}\n${indent}  <TextInput style={styles.${styleKey}} value={formValues[${JSON.stringify(id)}] ?? ''} onChangeText={(val) => setFormValues((prev) => ({ ...prev, [${JSON.stringify(id)}]: val }))} placeholder={${JSON.stringify(placeholder)}} placeholderTextColor="#9CA3AF" />\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'PasswordInput': {
      requiredImports.add('TextInput');
      requiredImports.add('View');
      requiredImports.add('Text');

      const label = properties.label || 'Password';
      const placeholder = properties.placeholder || 'Enter password...';

      const wrapperKey = `${styleKey}_wrap`;
      styleEntries[wrapperKey] = {
        marginHorizontal: 16,
        marginBottom: 12,
      };

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderColor: '#E4E4E7',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 14,
        color: '#18181B',
        ...baseRNStyles,
      };

      const labelKey = `${styleKey}_lbl`;
      styleEntries[labelKey] = {
        fontSize: 12,
        fontWeight: '600',
        color: '#18181B',
        marginBottom: 6,
      };

      return {
        jsx: `${indent}<View style={styles.${wrapperKey}}>\n${indent}  <Text style={styles.${labelKey}}>{${JSON.stringify(label)}}</Text>\n${indent}  <TextInput style={styles.${styleKey}} secureTextEntry={true} value={formValues[${JSON.stringify(id)}] ?? ''} onChangeText={(val) => setFormValues((prev) => ({ ...prev, [${JSON.stringify(id)}]: val }))} placeholder={${JSON.stringify(placeholder)}} placeholderTextColor="#9CA3AF" />\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Checkbox': {
      requiredImports.add('Pressable');
      requiredImports.add('View');
      requiredImports.add('Text');

      const label = properties.label || 'Checkbox Option';
      const isCheckedDefault = !!properties.checked;

      styleEntries[styleKey] = {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginHorizontal: 16,
        marginBottom: 12,
        ...baseRNStyles,
      };

      const boxKey = `${styleKey}_box`;
      styleEntries[boxKey] = {
        width: 20,
        height: 20,
        borderRadius: 5,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
      };

      const labelKey = `${styleKey}_lbl`;
      styleEntries[labelKey] = {
        fontSize: 13,
        color: '#18181B',
      };

      return {
        jsx: `${indent}<Pressable style={styles.${styleKey}} onPress={() => setToggleValues((prev) => ({ ...prev, [${JSON.stringify(id)}]: !(prev[${JSON.stringify(id)}] ?? ${isCheckedDefault}) }))} accessibilityRole="checkbox">\n${indent}  <View style={[styles.${boxKey}, { borderColor: (toggleValues[${JSON.stringify(id)}] ?? ${isCheckedDefault}) ? '#6D28D9' : '#D4D4D8', backgroundColor: (toggleValues[${JSON.stringify(id)}] ?? ${isCheckedDefault}) ? '#6D28D9' : '#FFFFFF' }]}>{(toggleValues[${JSON.stringify(id)}] ?? ${isCheckedDefault}) ? <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>✓</Text> : null}</View>\n${indent}  <Text style={styles.${labelKey}}>{${JSON.stringify(label)}}</Text>\n${indent}</Pressable>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Switch': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Switch');

      const label = properties.label || 'Enable setting';
      const isEnabledDefault = !!properties.enabled;

      styleEntries[styleKey] = {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginHorizontal: 16,
        marginBottom: 12,
        paddingVertical: 4,
        ...baseRNStyles,
      };

      const labelKey = `${styleKey}_lbl`;
      styleEntries[labelKey] = {
        fontSize: 14,
        color: '#18181B',
        fontWeight: '500',
      };

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={styles.${labelKey}}>{${JSON.stringify(label)}}</Text>\n${indent}  <Switch value={toggleValues[${JSON.stringify(id)}] ?? ${isEnabledDefault}} onValueChange={(next) => setToggleValues((prev) => ({ ...prev, [${JSON.stringify(id)}]: next }))} trackColor={{ false: '#D4D4D8', true: '#6D28D9' }} thumbColor="#FFFFFF" />\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'SelectInput': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Pressable');
      requiredImports.add('Alert');

      const label = properties.label;
      const placeholder = properties.placeholder || 'Select an option...';
      const options = Array.isArray(properties.options) ? properties.options : [];
      const optionsText = options.map((o) => (typeof o === 'string' ? o : o.label || o.value)).join(', ') || 'No options configured';

      const wrapperKey = `${styleKey}_wrap`;
      styleEntries[wrapperKey] = {
        marginHorizontal: 16,
        marginBottom: 12,
      };

      styleEntries[styleKey] = {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderColor: '#E4E4E7',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        ...baseRNStyles,
      };

      const labelKey = `${styleKey}_lbl`;
      styleEntries[labelKey] = {
        fontSize: 12,
        fontWeight: '600',
        color: '#18181B',
        marginBottom: 6,
      };

      return {
        jsx: `${indent}<View style={styles.${wrapperKey}}>${label ? `\n${indent}  <Text style={styles.${labelKey}}>{${JSON.stringify(label)}}</Text>` : ''}\n${indent}  <Pressable style={styles.${styleKey}} onPress={() => Alert.alert(${JSON.stringify(label || 'Select')}, ${JSON.stringify(`Options: ${optionsText}`)})}>\n${indent}    <Text style={{ fontSize: 13, color: '#71717A' }}>{${JSON.stringify(placeholder)}}</Text>\n${indent}    <Text style={{ fontSize: 12, color: '#A1A1AA' }}>▼</Text>\n${indent}  </Pressable>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    // ─── NAVIGATION ─────────────────────────────────────────────────────────
    case 'TopBar': {
      requiredImports.add('View');
      requiredImports.add('Text');

      const title = properties.label || properties.title || 'Screen Title';
      const subtitle = properties.subtitle;

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E4E4E7',
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginBottom: 12,
        ...baseRNStyles,
      };

      const titleKey = `${styleKey}_title`;
      styleEntries[titleKey] = {
        fontSize: 18,
        fontWeight: '700',
        color: '#18181B',
      };

      const subKey = `${styleKey}_sub`;
      styleEntries[subKey] = {
        fontSize: 12,
        color: '#71717A',
        marginTop: 2,
      };

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={styles.${titleKey}}>{${JSON.stringify(title)}}</Text>${subtitle ? `\n${indent}  <Text style={styles.${subKey}}>{${JSON.stringify(subtitle)}}</Text>` : ''}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Navigation': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Pressable');

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E4E4E7',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        ...baseRNStyles,
      };

      const titleKey = `${styleKey}_title`;
      styleEntries[titleKey] = {
        fontSize: 16,
        fontWeight: '700',
        color: '#18181B',
      };

      const tabs = properties.navItems && properties.navItems.length > 0
        ? properties.navItems
        : [{ label: 'Feed' }, { label: 'Explore' }, { label: 'Profile' }];

      const tabsJSX = tabs.map((tab) => {
        const targetScreen = tab.targetScreenId ? screenIdToNameMap.get(tab.targetScreenId) : undefined;
        let tabPress = '';
        if (targetScreen) {
          tabPress = `navigation.navigate('${targetScreen}')`;
        } else {
          requiredImports.add('Alert');
          tabPress = `Alert.alert('Nav', ${JSON.stringify(tab.label)})`;
        }
        return `<Pressable onPress={() => { ${tabPress}; }}><Text style={{ fontSize: 13, fontWeight: '500', color: '#71717A' }}>{${JSON.stringify(tab.label)}}</Text></Pressable>`;
      }).join(`\n${indent}    `);

      const label = properties.label || 'App Header';
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={styles.${titleKey}}>{${JSON.stringify(label)}}</Text>\n${indent}  <View style={{ flexDirection: 'row', gap: 14 }}>\n${indent}    ${tabsJSX}\n${indent}  </View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'BottomNav': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Pressable');

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#E4E4E7',
        paddingVertical: 10,
        paddingHorizontal: 16,
        marginTop: 16,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        ...baseRNStyles,
      };

      const tabs = properties.navItems && properties.navItems.length > 0
        ? properties.navItems
        : [{ label: 'Home' }, { label: 'Profile' }];

      const tabsJSX = tabs.map((tab, i) => {
        const targetScreen = tab.targetScreenId ? screenIdToNameMap.get(tab.targetScreenId) : undefined;
        let tabPress = '';
        if (targetScreen) {
          tabPress = `navigation.navigate('${targetScreen}')`;
        } else {
          requiredImports.add('Alert');
          tabPress = `Alert.alert('Tab', ${JSON.stringify(tab.label)})`;
        }
        const isActive = i === 0;
        const color = isActive ? '#6D28D9' : '#71717A';
        const dotBg = isActive ? '#6D28D9' : '#D4D4D8';

        return `${indent}  <Pressable onPress={() => { ${tabPress}; }} style={{ alignItems: 'center', gap: 3 }}>\n${indent}    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '${dotBg}' }} />\n${indent}    <Text style={{ fontSize: 11, color: '${color}', fontWeight: '${isActive ? '600' : '400'}' }}>{${JSON.stringify(tab.label)}}</Text>\n${indent}  </Pressable>`;
      }).join('\n');

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${tabsJSX}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'TabBar': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Pressable');

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E4E4E7',
        flexDirection: 'row',
        marginHorizontal: 16,
        marginBottom: 12,
        ...baseRNStyles,
      };

      const tabs = properties.navItems && properties.navItems.length > 0
        ? properties.navItems
        : [{ label: 'Overview' }, { label: 'Activity' }, { label: 'Settings' }];

      const tabsJSX = tabs.map((tab, idx) => {
        const targetScreen = tab.targetScreenId ? screenIdToNameMap.get(tab.targetScreenId) : undefined;
        let tabPress = '';
        if (targetScreen) {
          tabPress = `navigation.navigate('${targetScreen}')`;
        } else {
          requiredImports.add('Alert');
          tabPress = `Alert.alert('Tab', ${JSON.stringify(tab.label)})`;
        }
        const isSelected = properties.selected ? properties.selected === String(idx) || properties.selected === tab.label : idx === 0;
        return `${indent}  <Pressable onPress={() => { ${tabPress}; }} style={{ flex: 1, paddingVertical: 10, alignItems: 'center', borderBottomWidth: ${isSelected ? 2 : 0}, borderBottomColor: '#6D28D9' }}>\n${indent}    <Text style={{ fontSize: 13, fontWeight: '${isSelected ? '700' : '500'}', color: '${isSelected ? '#6D28D9' : '#71717A'}' }}>{${JSON.stringify(tab.label)}}</Text>\n${indent}  </Pressable>`;
      }).join('\n');

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${tabsJSX}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    // ─── APP ELEMENTS ────────────────────────────────────────────────────────
    case 'Image': {
      requiredImports.add('Image');
      requiredImports.add('View');

      const wrapperKey = `${styleKey}_wrapper`;
      styleEntries[wrapperKey] = {
        marginHorizontal: 16,
        marginBottom: 16,
      };

      styleEntries[styleKey] = {
        width: '100%',
        height: 180,
        borderRadius: 12,
        ...baseRNStyles,
      };

      const src = properties.src || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600';
      return {
        jsx: `${indent}<View style={styles.${wrapperKey}}>\n${indent}  <Image source={{ uri: ${JSON.stringify(src)} }} style={styles.${styleKey}} resizeMode="cover" />\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'List': {
      requiredImports.add('View');
      requiredImports.add('Text');

      styleEntries[styleKey] = {
        backgroundColor: '#FFFFFF',
        borderColor: '#E4E4E7',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 4,
        marginHorizontal: 16,
        marginBottom: 16,
        ...baseRNStyles,
      };

      const itemKey = `${styleKey}_item`;
      styleEntries[itemKey] = {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F4F4F5',
      };

      const rawItems = properties.listItems || properties.items;
      const items = Array.isArray(rawItems) && rawItems.length > 0
        ? rawItems.map((item) => (typeof item === 'string' ? item : (item as { title?: string; label?: string }).title || (item as { title?: string; label?: string }).label || 'Item'))
        : ['Item 1', 'Item 2', 'Item 3'];

      const itemsJSX = items.map((itemText, idx) => {
        const isLast = idx === items.length - 1;
        const borderStyle = isLast ? ', { borderBottomWidth: 0 }' : '';
        return `${indent}  <View style={[styles.${itemKey}${borderStyle}]}>\n${indent}    <Text style={{ fontSize: 13, color: '#18181B' }}>{${JSON.stringify(itemText)}}</Text>\n${indent}    <Text style={{ fontSize: 14, color: '#A1A1AA' }}>›</Text>\n${indent}</View>`;
      }).join('\n');

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${itemsJSX}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'SearchBar': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('TextInput');

      const placeholder = properties.placeholder || 'Search...';

      styleEntries[styleKey] = {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F4F4F5',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginHorizontal: 16,
        marginBottom: 12,
        gap: 8,
        ...baseRNStyles,
      };

      const inputKey = `${styleKey}_input`;
      styleEntries[inputKey] = {
        flex: 1,
        fontSize: 13,
        color: '#18181B',
        padding: 0,
      };

      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={{ fontSize: 14, color: '#71717A' }}>🔍</Text>\n${indent}  <TextInput style={styles.${inputKey}} value={formValues[${JSON.stringify(id)}] ?? ''} onChangeText={(val) => setFormValues((prev) => ({ ...prev, [${JSON.stringify(id)}]: val }))} placeholder={${JSON.stringify(placeholder)}} placeholderTextColor="#9CA3AF" />\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Icon': {
      requiredImports.add('View');
      requiredImports.add('Text');
      styleEntries[styleKey] = {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginHorizontal: 16,
        marginVertical: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        backgroundColor: '#F5F3FF',
        borderRadius: 12,
        ...baseRNStyles,
      };
      const iconLabel = properties.label || 'Featured';
      const iconColor = properties.iconColor || '#6D28D9';
      const iconSize = Number(properties.iconSize || 20);
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={{ fontSize: ${iconSize}, color: ${JSON.stringify(iconColor)} }}>✦</Text>\n${indent}  <Text style={{ fontSize: 13, fontWeight: '600', color: '#18181B' }}>{${JSON.stringify(iconLabel)}}</Text>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Row':
    case 'Column': {
      requiredImports.add('View');
      requiredImports.add('Text');
      styleEntries[styleKey] = {
        flexDirection: type === 'Row' ? 'row' : 'column',
        flexWrap: type === 'Row' ? 'wrap' : 'nowrap',
        gap: 10,
        marginHorizontal: 16,
        marginVertical: 8,
        padding: 12,
        backgroundColor: '#FAFAFA',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E4E4E7',
        ...baseRNStyles,
      };
      const childJSXList: string[] = [];
      if (children && children.length > 0) {
        children.forEach((child) => {
          const childRes = generateElementJSX(child, screenIdToNameMap, `${indent}  `);
          childJSXList.push(childRes.jsx);
          Object.assign(styleEntries, childRes.styles);
          childRes.requiredImports.forEach((imp) => requiredImports.add(imp));
        });
      }
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${childJSXList.length > 0 ? childJSXList.join('\n') : `${indent}  <Text style={{ fontSize: 12, color: '#71717A' }}>${type} Container</Text>`}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Grid': {
      requiredImports.add('View');
      requiredImports.add('Text');
      const cols = Math.min(3, Math.max(2, Number(properties.columns || 2)));
      const tiles = properties.listItems || ['Item 1', 'Item 2', 'Item 3', 'Item 4'];
      styleEntries[styleKey] = {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginHorizontal: 16,
        marginVertical: 8,
        ...baseRNStyles,
      };
      const tileKey = `${styleKey}_tile`;
      styleEntries[tileKey] = {
        width: cols === 3 ? '31%' : '47%',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E4E4E7',
        borderRadius: 12,
        padding: 12,
        alignItems: 'center',
      };
      const tilesJSX = tiles
        .map(
          (t) =>
            `${indent}  <View style={styles.${tileKey}}><Text style={{ fontSize: 12, fontWeight: '600', color: '#18181B' }}>{${JSON.stringify(String(t))}}</Text></View>`
        )
        .join('\n');
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${tilesJSX}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'ScrollView': {
      requiredImports.add('ScrollView');
      requiredImports.add('View');
      requiredImports.add('Text');
      const items = properties.listItems || ['Card 1', 'Card 2', 'Card 3'];
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        ...baseRNStyles,
      };
      const itemKey = `${styleKey}_card`;
      styleEntries[itemKey] = {
        width: 130,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E4E4E7',
        borderRadius: 12,
        padding: 12,
        marginRight: 10,
      };
      const cardsJSX = items
        .map(
          (label, idx) =>
            `${indent}  <View style={styles.${itemKey}}><Text style={{ fontSize: 10, fontWeight: '700', color: '#6D28D9' }}>#${idx + 1}</Text><Text style={{ fontSize: 12, fontWeight: '600', color: '#18181B', marginTop: 4 }}>{${JSON.stringify(String(label))}}</Text></View>`
        )
        .join('\n');
      return {
        jsx: `${indent}<ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.${styleKey}}>\n${cardsJSX}\n${indent}</ScrollView>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'SafeArea': {
      requiredImports.add('SafeAreaView');
      requiredImports.add('View');
      requiredImports.add('Text');
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 6,
        padding: 14,
        backgroundColor: '#F8FAFC',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        ...baseRNStyles,
      };
      return {
        jsx: `${indent}<SafeAreaView style={styles.${styleKey}}>\n${indent}  <View><Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>{${JSON.stringify(properties.title || 'Safe Area Region')}}</Text>${properties.subtitle ? `<Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>{${JSON.stringify(properties.subtitle)}}</Text>` : ''}</View>\n${indent}</SafeAreaView>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Radio': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Pressable');
      const opts = properties.options || [
        { label: 'Option A', value: 'a' },
        { label: 'Option B', value: 'b' },
      ];
      const defaultVal = properties.selected || opts[0]?.value || 'a';
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        gap: 6,
        ...baseRNStyles,
      };
      const optJSX = opts
        .map(
          (o) =>
            `${indent}  <Pressable onPress={() => setFormValues((prev) => ({ ...prev, [${JSON.stringify(id)}]: ${JSON.stringify(o.value)} }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: (formValues[${JSON.stringify(id)}] ?? ${JSON.stringify(defaultVal)}) === ${JSON.stringify(o.value)} ? '#6D28D9' : '#E4E4E7', backgroundColor: '#FFFFFF' }}><Text style={{ color: '#6D28D9', fontWeight: '700' }}>{(formValues[${JSON.stringify(id)}] ?? ${JSON.stringify(defaultVal)}) === ${JSON.stringify(o.value)} ? '◉' : '○'}</Text><Text style={{ fontSize: 13, color: '#18181B' }}>{${JSON.stringify(o.label)}}</Text></Pressable>`
        )
        .join('\n');
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${properties.label ? `${indent}  <Text style={{ fontSize: 12, fontWeight: '600', color: '#18181B', marginBottom: 4 }}>{${JSON.stringify(properties.label)}}</Text>\n` : ''}${optJSX}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'DatePicker': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('TextInput');
      const defaultDate = properties.dateValue || '2026-12-15';
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        ...baseRNStyles,
      };
      const boxKey = `${styleKey}_box`;
      styleEntries[boxKey] = {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E4E4E7',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 13,
        color: '#18181B',
      };
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={{ fontSize: 12, fontWeight: '600', color: '#18181B', marginBottom: 6 }}>{${JSON.stringify(properties.label || 'Date (YYYY-MM-DD)')}}</Text>\n${indent}  <TextInput style={styles.${boxKey}} value={formValues[${JSON.stringify(id)}] ?? ${JSON.stringify(defaultDate)}} onChangeText={(v) => setFormValues((p) => ({ ...p, [${JSON.stringify(id)}]: v }))} placeholder="YYYY-MM-DD" />\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Drawer': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Pressable');
      const items = properties.navItems || [{ label: 'Overview' }, { label: 'Settings' }];
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        padding: 12,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E4E4E7',
        gap: 6,
        ...baseRNStyles,
      };
      const itemsJSX = items
        .map((it) => {
          const targetScreen = it.targetScreenId ? screenIdToNameMap.get(it.targetScreenId) : undefined;
          const press = targetScreen ? `navigation.navigate('${targetScreen}')` : `Alert.alert('Menu', ${JSON.stringify(it.label)})`;
          if (!targetScreen) requiredImports.add('Alert');
          return `${indent}  <Pressable onPress={() => ${press}} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#FAFAFA' }}><Text style={{ fontSize: 13, color: '#18181B', fontWeight: '500' }}>{${JSON.stringify(it.label)}}</Text><Text style={{ color: '#A1A1AA' }}>›</Text></Pressable>`;
        })
        .join('\n');
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={{ fontSize: 13, fontWeight: '700', color: '#18181B', marginBottom: 4 }}>{${JSON.stringify(properties.label || 'Drawer Menu')}}</Text>\n${itemsJSX}\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'ProfileCard': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Image');
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        padding: 14,
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E4E4E7',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        ...baseRNStyles,
      };
      const imgUrl = properties.src || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80';
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Image source={{ uri: ${JSON.stringify(imgUrl)} }} style={{ width: 48, height: 48, borderRadius: 24 }} />\n${indent}  <View style={{ flex: 1 }}>\n${indent}    <Text style={{ fontSize: 14, fontWeight: '700', color: '#18181B' }}>{${JSON.stringify(properties.title || 'Avery Patel')}}</Text>\n${indent}    <Text style={{ fontSize: 12, color: '#52525B' }}>{${JSON.stringify(properties.subtitle || 'Member')}}</Text>\n${indent}  </View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Notification': {
      requiredImports.add('View');
      requiredImports.add('Text');
      const sev = properties.severity || 'info';
      const bg = sev === 'success' ? '#ECFDF5' : sev === 'warning' ? '#FFFBEB' : '#EEF2FF';
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        padding: 12,
        borderRadius: 12,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: '#E4E4E7',
        ...baseRNStyles,
      };
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={{ fontSize: 13, fontWeight: '700', color: '#18181B' }}>{${JSON.stringify(properties.title || 'Notification')}}</Text>\n${indent}  <Text style={{ fontSize: 12, color: '#52525B', marginTop: 2 }}>{${JSON.stringify(properties.description || '')}}</Text>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'ProgressBar': {
      requiredImports.add('View');
      requiredImports.add('Text');
      const pct = Math.min(100, Math.max(0, Number(properties.progress ?? 65)));
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        ...baseRNStyles,
      };
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}><Text style={{ fontSize: 12, fontWeight: '600', color: '#18181B' }}>{${JSON.stringify(properties.label || 'Progress')}}</Text><Text style={{ fontSize: 12, fontWeight: '700', color: '#6D28D9' }}>${pct}%</Text></View>\n${indent}  <View style={{ height: 8, borderRadius: 99, backgroundColor: '#E4E4E7', overflow: 'hidden' }}><View style={{ width: '${pct}%', height: '100%', backgroundColor: '#6D28D9' }} /></View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'Chart': {
      requiredImports.add('View');
      requiredImports.add('Text');
      const vals = Array.isArray(properties.chartValues) && properties.chartValues.length > 0 ? properties.chartValues : [40, 68, 52, 85, 74];
      const labels = Array.isArray(properties.chartLabels) && properties.chartLabels.length > 0 ? properties.chartLabels : ['M', 'T', 'W', 'T', 'F'];
      const maxVal = Math.max(1, ...vals);
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        padding: 14,
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E4E4E7',
        ...baseRNStyles,
      };
      const barsJSX = vals
        .map((v, idx) => {
          const hPct = Math.max(12, Math.round((v / maxVal) * 80));
          return `${indent}    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}><View style={{ width: '72%', height: ${hPct}, borderRadius: 4, backgroundColor: ${idx === vals.length - 1 ? "'#6D28D9'" : "'#DDD6FE'"} }} /><Text style={{ fontSize: 10, color: '#71717A', marginTop: 4 }}>{${JSON.stringify(labels[idx] || String(idx + 1))}}</Text></View>`;
        })
        .join('\n');
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Text style={{ fontSize: 13, fontWeight: '700', color: '#18181B', marginBottom: 10 }}>{${JSON.stringify(properties.title || 'Weekly Activity')}}</Text>\n${indent}  <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 100, gap: 6 }}>\n${barsJSX}\n${indent}  </View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    case 'MediaCard': {
      requiredImports.add('View');
      requiredImports.add('Text');
      requiredImports.add('Image');
      styleEntries[styleKey] = {
        marginHorizontal: 16,
        marginVertical: 8,
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E4E4E7',
        overflow: 'hidden',
        ...baseRNStyles,
      };
      const img = properties.src || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';
      return {
        jsx: `${indent}<View style={styles.${styleKey}}>\n${indent}  <Image source={{ uri: ${JSON.stringify(img)} }} style={{ width: '100%', height: 120 }} resizeMode="cover" />\n${indent}  <View style={{ padding: 12 }}>\n${indent}    <Text style={{ fontSize: 14, fontWeight: '700', color: '#18181B' }}>{${JSON.stringify(properties.title || 'Featured Episode')}}</Text>\n${indent}    <Text style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>{${JSON.stringify(properties.subtitle || '')}}</Text>\n${indent}  </View>\n${indent}</View>`,
        styles: styleEntries,
        requiredImports,
      };
    }

    default: {
      requiredImports.add('View');
      requiredImports.add('Text');
      styleEntries[styleKey] = {
        padding: 16,
        margin: 8,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: '#E4E4E7',
        ...baseRNStyles,
      };
      return {
        jsx: `${indent}<View style={styles.${styleKey}}><Text style={{ fontSize: 12, color: '#71717A' }}>{${JSON.stringify(element.name || element.id)}}</Text></View>`,
        styles: styleEntries,
        requiredImports,
      };
    }
  }
}

/** Formats a full StyleSheet.create declaration from a dictionary of style objects */
export function generateStyleSheetDeclaration(stylesDict: Record<string, Record<string, unknown>>): string {
  const parts = Object.entries(stylesDict).map(([key, styleObj]) => {
    return `  ${key}: ${formatStyleObj(styleObj, '  ')},`;
  });

  return `const styles = StyleSheet.create({\n${parts.join('\n')}\n});`;
}
