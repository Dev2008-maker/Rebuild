import type { VFElement } from '../types/componentModel';

function genId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).substring(2, 9);
  return `${prefix}-${rand}`;
}

export interface MobileScreenLayoutOption {
  id: 'feed' | 'profile' | 'details' | 'blank';
  title: string;
  description: string;
  badge: string;
  createElements: () => VFElement[];
}

export const MOBILE_SCREEN_LAYOUTS: MobileScreenLayoutOption[] = [
  {
    id: 'feed',
    title: 'Feed & Discover',
    description: 'Home discovery screen with search header, hero showcase card, and content stream.',
    badge: 'Popular',
    createElements: () => [
      {
        id: genId('nav'),
        type: 'Navigation',
        name: 'Header Bar',
        properties: {
          label: 'Discover',
          navItems: [{ label: 'All' }, { label: 'Trending' }, { label: 'Featured' }],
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
        id: genId('input'),
        type: 'Input',
        name: 'Search Bar',
        properties: { placeholder: 'Search articles, topics or creators...' },
        styles: {
          padding: '10px 14px',
          margin: '12px 16px',
          borderRadius: '10px',
          backgroundColor: '#F4F4F5',
          fontSize: '13px',
          color: '#18181B',
          border: '1px solid #E4E4E7',
        },
      },
      {
        id: genId('card'),
        type: 'Card',
        name: 'Featured Story',
        properties: {
          title: 'Design Systems in 2026',
          subtitle: 'Exploring modern visual workflows and design paradigms',
          imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
        },
        styles: {
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          margin: '0 16px 16px 16px',
          border: '1px solid #E4E4E7',
          padding: '16px',
        },
      },
      {
        id: genId('btn'),
        type: 'Button',
        name: 'Explore Action',
        properties: { label: 'Read Story', action: { type: 'none' } },
        styles: {
          backgroundColor: '#6D28D9',
          color: '#FFFFFF',
          borderRadius: '10px',
          padding: '12px',
          margin: '0 16px 16px 16px',
          fontSize: '14px',
          fontWeight: '600',
          textAlign: 'center',
          display: 'block',
        },
      },
      {
        id: genId('bottom-nav'),
        type: 'BottomNav',
        name: 'Tab Bar',
        properties: {
          items: [
            { label: 'Home', icon: 'home' },
            { label: 'Explore', icon: 'search' },
            { label: 'Saved', icon: 'bookmark' },
            { label: 'Profile', icon: 'user' },
          ],
        },
        styles: {
          backgroundColor: '#FFFFFF',
          borderTop: '1px solid #E4E4E7',
          padding: '8px 16px',
          display: 'flex',
          justifyContent: 'space-around',
        },
      },
    ],
  },
  {
    id: 'profile',
    title: 'User Profile',
    description: 'Clean user account view with avatar, member stats, action buttons, and settings list.',
    badge: 'Account',
    createElements: () => [
      {
        id: genId('nav'),
        type: 'Navigation',
        name: 'Header Bar',
        properties: {
          label: 'My Account',
          navItems: [],
        },
        styles: {
          backgroundColor: '#FFFFFF',
          padding: '14px 16px',
          borderBottom: '1px solid #E4E4E7',
        },
      },
      {
        id: genId('img'),
        type: 'Image',
        name: 'Avatar Photo',
        properties: {
          url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
          altText: 'User avatar',
        },
        styles: {
          width: '84px',
          height: '84px',
          borderRadius: '9999px',
          margin: '20px auto 12px auto',
          display: 'block',
        },
      },
      {
        id: genId('text-name'),
        type: 'Text',
        name: 'User Name',
        properties: { content: 'Elena Rostova' },
        styles: {
          fontSize: '20px',
          fontWeight: '700',
          color: '#18181B',
          textAlign: 'center',
          margin: '0 16px 4px 16px',
        },
      },
      {
        id: genId('text-bio'),
        type: 'Text',
        name: 'User Bio',
        properties: { content: 'Product Architect & Creative Designer' },
        styles: {
          fontSize: '13px',
          color: '#71717A',
          textAlign: 'center',
          margin: '0 16px 16px 16px',
        },
      },
      {
        id: genId('btn-edit'),
        type: 'Button',
        name: 'Edit Profile Button',
        properties: { label: 'Edit Profile', action: { type: 'none' } },
        styles: {
          backgroundColor: '#F4F4F5',
          color: '#18181B',
          borderRadius: '10px',
          padding: '10px 16px',
          margin: '0 16px 16px 16px',
          fontSize: '13px',
          fontWeight: '600',
          textAlign: 'center',
          display: 'block',
          border: '1px solid #E4E4E7',
        },
      },
      {
        id: genId('list'),
        type: 'List',
        name: 'Preferences List',
        properties: {
          items: [
            { title: 'Notification Settings', subtitle: 'Push alerts & digests' },
            { title: 'Privacy & Security', subtitle: 'Two-factor authentication' },
            { title: 'App Appearance', subtitle: 'Light theme active' },
          ],
        },
        styles: {
          margin: '0 16px 16px 16px',
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          border: '1px solid #E4E4E7',
        },
      },
    ],
  },
  {
    id: 'details',
    title: 'Product & Details',
    description: 'Showcase view featuring prominent photography, pricing, key specs, and instant CTA.',
    badge: 'Commerce',
    createElements: () => [
      {
        id: genId('nav'),
        type: 'Navigation',
        name: 'Header Bar',
        properties: {
          label: 'Product Details',
          navItems: [],
        },
        styles: {
          backgroundColor: '#FFFFFF',
          padding: '14px 16px',
          borderBottom: '1px solid #E4E4E7',
        },
      },
      {
        id: genId('img-prod'),
        type: 'Image',
        name: 'Product Hero Image',
        properties: {
          url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
          altText: 'Smartwatch',
        },
        styles: {
          width: '100%',
          height: '220px',
          borderRadius: '0px',
          margin: '0 0 16px 0',
        },
      },
      {
        id: genId('text-title'),
        type: 'Text',
        name: 'Item Title',
        properties: { content: 'Aura Chrono Smartwatch' },
        styles: {
          fontSize: '22px',
          fontWeight: '800',
          color: '#18181B',
          margin: '0 16px 6px 16px',
        },
      },
      {
        id: genId('text-price'),
        type: 'Text',
        name: 'Item Price',
        properties: { content: '$299.00 USD' },
        styles: {
          fontSize: '18px',
          fontWeight: '700',
          color: '#6D28D9',
          margin: '0 16px 12px 16px',
        },
      },
      {
        id: genId('text-desc'),
        type: 'Text',
        name: 'Item Description',
        properties: {
          content: 'Engineered with titanium housing, Sapphire crystal glass, and continuous biometric tracking. Up to 7 days battery life on a single charge.',
        },
        styles: {
          fontSize: '13px',
          color: '#52525B',
          lineHeight: '1.6',
          margin: '0 16px 20px 16px',
        },
      },
      {
        id: genId('btn-buy'),
        type: 'Button',
        name: 'Checkout Button',
        properties: { label: 'Add to Bag — $299', action: { type: 'none' } },
        styles: {
          backgroundColor: '#6D28D9',
          color: '#FFFFFF',
          borderRadius: '12px',
          padding: '14px 20px',
          margin: '0 16px 16px 16px',
          fontSize: '14px',
          fontWeight: '700',
          textAlign: 'center',
          display: 'block',
        },
      },
    ],
  },
  {
    id: 'blank',
    title: 'Blank Screen',
    description: 'Empty mobile screen ready for adding custom blocks and custom layouts.',
    badge: 'Clean Canvas',
    createElements: () => [
      {
        id: genId('nav'),
        type: 'Navigation',
        name: 'Header Bar',
        properties: {
          label: 'New Screen',
          navItems: [],
        },
        styles: {
          backgroundColor: '#FFFFFF',
          padding: '14px 16px',
          borderBottom: '1px solid #E4E4E7',
        },
      },
    ],
  },
];
