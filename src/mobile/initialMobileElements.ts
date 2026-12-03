import type { VFElement, VFScreen } from '../types/componentModel';

export const initialMobileElements: VFElement[] = [
  {
    id: 'mob-header-nav',
    type: 'Navigation',
    name: 'Top Navigation',
    properties: {
      label: 'Rebuild Mobile',
      navItems: [
        { label: 'Feed', targetScreenId: 'screen-home' },
        { label: 'Profile', targetScreenId: 'screen-profile' },
      ],
    },
    styles: {
      backgroundColor: '#FFFFFF',
      padding: '12px 16px',
      borderBottom: '1px solid #E4E4E7',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
  },
  {
    id: 'mob-welcome-text',
    type: 'Text',
    name: 'Welcome Headline',
    properties: {
      content: 'Welcome to your visual mobile workspace',
    },
    styles: {
      fontSize: '20px',
      fontWeight: '700',
      color: '#18181B',
      margin: '16px 16px 8px 16px',
      textAlign: 'left',
    },
  },
  {
    id: 'mob-hero-card',
    type: 'Card',
    name: 'Featured Card',
    properties: {
      title: 'Design native screens with ease',
      description: 'Drag components from the left palette, arrange layers, customize colors, configure screen navigation, and export to real Expo / React Native code.',
    },
    styles: {
      backgroundColor: '#FAF5FF',
      borderColor: '#EDE9FE',
      borderWidth: '1px',
      borderRadius: '14px',
      padding: '16px',
      margin: '8px 16px 16px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
    },
  },
  {
    id: 'mob-action-btn',
    type: 'Button',
    name: 'Primary Button',
    properties: {
      label: 'View Profile Screen',
      action: {
        type: 'navigate',
        targetScreenId: 'screen-profile',
      },
    },
    styles: {
      backgroundColor: '#6D28D9',
      color: '#FFFFFF',
      borderRadius: '8px',
      padding: '12px 20px',
      margin: '0 16px 16px 16px',
      fontSize: '14px',
      fontWeight: '600',
      textAlign: 'center',
      display: 'block',
    },
  },
  {
    id: 'mob-divider-1',
    type: 'Divider',
    name: 'Section Divider',
    properties: {},
    styles: {
      borderColor: '#F4F4F5',
      borderWidth: '1px',
      margin: '8px 16px 16px 16px',
    },
  },
  {
    id: 'mob-search-input',
    type: 'Input',
    name: 'Search Input',
    properties: {
      placeholder: 'Search modules or components...',
    },
    styles: {
      backgroundColor: '#FFFFFF',
      borderColor: '#E4E4E7',
      borderWidth: '1px',
      borderRadius: '8px',
      padding: '10px 14px',
      margin: '0 16px 16px 16px',
      fontSize: '13px',
      color: '#18181B',
    },
  },
  {
    id: 'mob-feed-list',
    type: 'List',
    name: 'Recent Activities',
    properties: {
      listItems: [
        'Multi-screen Expo generator ready',
        'Added responsive bottom navigation',
        'Configured native stack transitions',
      ],
    },
    styles: {
      backgroundColor: '#FFFFFF',
      borderColor: '#E4E4E7',
      borderWidth: '1px',
      borderRadius: '12px',
      margin: '0 16px 16px 16px',
      padding: '8px 16px',
    },
  },
  {
    id: 'mob-bottom-nav',
    type: 'BottomNav',
    name: 'Bottom Navigation',
    properties: {
      navItems: [
        { label: 'Home', targetScreenId: 'screen-home' },
        { label: 'Profile', targetScreenId: 'screen-profile' },
      ],
    },
    styles: {
      backgroundColor: '#FFFFFF',
      borderColor: '#E4E4E7',
      borderWidth: '1px',
      padding: '10px 16px',
      margin: '16px 0 0 0',
    },
  },
];

export const profileScreenElements: VFElement[] = [
  {
    id: 'prof-header-nav',
    type: 'Navigation',
    name: 'Profile Navigation',
    properties: {
      label: 'User Profile',
      navItems: [
        { label: 'Home', targetScreenId: 'screen-home' },
      ],
    },
    styles: {
      backgroundColor: '#FFFFFF',
      padding: '12px 16px',
      borderBottom: '1px solid #E4E4E7',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
  },
  {
    id: 'prof-user-card',
    type: 'Card',
    name: 'User Card',
    properties: {
      title: 'Alex Chen',
      description: 'Senior Mobile Engineer • VisualForge Design System Team',
    },
    styles: {
      backgroundColor: '#FFFFFF',
      borderColor: '#E4E4E7',
      borderWidth: '1px',
      borderRadius: '14px',
      padding: '16px',
      margin: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
    },
  },
  {
    id: 'prof-settings-list',
    type: 'List',
    name: 'Settings Menu',
    properties: {
      listItems: [
        'Account & Security',
        'App Preferences',
        'Export Configuration',
        'Help & Support',
      ],
    },
    styles: {
      backgroundColor: '#FFFFFF',
      borderColor: '#E4E4E7',
      borderWidth: '1px',
      borderRadius: '12px',
      margin: '0 16px 16px 16px',
      padding: '8px 16px',
    },
  },
  {
    id: 'prof-back-btn',
    type: 'Button',
    name: 'Back Button',
    properties: {
      label: '← Back to Home Screen',
      action: {
        type: 'navigate',
        targetScreenId: 'screen-home',
      },
    },
    styles: {
      backgroundColor: '#18181B',
      color: '#FFFFFF',
      borderRadius: '8px',
      padding: '12px 20px',
      margin: '0 16px 16px 16px',
      fontSize: '14px',
      fontWeight: '600',
      textAlign: 'center',
      display: 'block',
    },
  },
  {
    id: 'prof-bottom-nav',
    type: 'BottomNav',
    name: 'Profile Bottom Nav',
    properties: {
      navItems: [
        { label: 'Home', targetScreenId: 'screen-home' },
        { label: 'Profile', targetScreenId: 'screen-profile' },
      ],
    },
    styles: {
      backgroundColor: '#FFFFFF',
      borderColor: '#E4E4E7',
      borderWidth: '1px',
      padding: '10px 16px',
      margin: '16px 0 0 0',
    },
  },
];

export const initialMobileScreens: VFScreen[] = [
  {
    id: 'screen-home',
    name: 'Home',
    backgroundColor: '#FFFFFF',
    elements: initialMobileElements,
  },
  {
    id: 'screen-profile',
    name: 'Profile',
    backgroundColor: '#FFFFFF',
    elements: profileScreenElements,
  },
];
