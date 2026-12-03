/**
 * VisualForge 3D Scene Data Model
 * Serializes Three.js 3D meshes, materials, physics animation, lighting and typography overlays.
 */

export type ThreeDObjectType = 'sphere' | 'cube' | 'torus' | 'hologram' | 'text';

export type ThreeDMaterialType = 'standard' | 'physical' | 'wireframe' | 'hologram';

export interface ThreeDMaterialConfig {
  type: ThreeDMaterialType;
  color: string;
  roughness: number;
  metalness: number;
  opacity: number;
  wireframe: boolean;
  emissive: string;
  emissiveIntensity: number;
}

export interface ThreeDAnimationConfig {
  spinSpeed: [number, number, number]; // [rotX, rotY, rotZ]
  floatSpeed: number;                 // Frequency of sine wave floating
  floatIntensity: number;             // Amplitude of vertical float (e.g. 0.3)
}

export interface ThreeDTextConfig {
  text: string;
  fontSize: number;
  color: string;
  isHeadline: boolean;
}

export interface ThreeDObject {
  id: string;
  name: string;
  type: ThreeDObjectType;
  position: [number, number, number];
  rotation: [number, number, number]; // in radians
  scale: [number, number, number];
  material: ThreeDMaterialConfig;
  animation: ThreeDAnimationConfig;
  textConfig?: ThreeDTextConfig;
}

export interface OverlayTypography {
  enabled: boolean;
  badge: string;
  headline: string;
  description: string;
  buttonText: string;
  buttonUrl: string;
}

export interface ThreeDSceneConfig {
  id: string;
  name: string;
  backgroundColor: string;
  ambientLightColor: string;
  ambientLightIntensity: number;
  directionalLightColor: string;
  directionalLightIntensity: number;
  directionalLightPosition: [number, number, number];
  showGrid: boolean;
  isPlaying: boolean;
  cameraPosition: [number, number, number];
  objects: ThreeDObject[];
  overlayTypography: OverlayTypography;
}

/**
 * Default starter 3D scene inspired by Dotlinecode & ChainGPT.
 * Features a floating holographic faceted crystal, an orbiting cyber ring, floating spheres, and editorial typography.
 */
export const DEFAULT_STARTER_3D_SCENE: ThreeDSceneConfig = {
  id: 'scene-default-3d',
  name: 'Holographic Spatial Studio',
  backgroundColor: '#09090D',
  ambientLightColor: '#FFFFFF',
  ambientLightIntensity: 0.9,
  directionalLightColor: '#06B6D4',
  directionalLightIntensity: 2.2,
  directionalLightPosition: [5, 8, 6],
  showGrid: true,
  isPlaying: true,
  cameraPosition: [0, 1.5, 7],
  overlayTypography: {
    enabled: true,
    badge: 'SPATIAL EXPERIENCE • 3D ENGINE',
    headline: 'We sculpt dimensions that defy the flat web.',
    description: 'Interactive real-time 3D creation platform. Drag mouse to orbit. Scroll to zoom. Add, transform and animate genuine Three.js meshes visually.',
    buttonText: 'Explore Showreel',
    buttonUrl: '#explore',
  },
  objects: [
    {
      id: 'obj-hologram-center',
      name: 'Floating Holographic Crystal',
      type: 'hologram',
      position: [0, 0, 0],
      rotation: [0.2, 0.4, 0],
      scale: [1.2, 1.2, 1.2],
      material: {
        type: 'hologram',
        color: '#7C3AED',
        roughness: 0.15,
        metalness: 0.25,
        opacity: 0.88,
        wireframe: false,
        emissive: '#06B6D4',
        emissiveIntensity: 0.4,
      },
      animation: {
        spinSpeed: [0.005, 0.012, 0.003],
        floatSpeed: 1.5,
        floatIntensity: 0.35,
      },
    },
    {
      id: 'obj-torus-ring',
      name: 'Cyber Orbit Ring',
      type: 'torus',
      position: [0, -0.2, 0],
      rotation: [1.2, 0, 0],
      scale: [1.5, 1.5, 1.5],
      material: {
        type: 'standard',
        color: '#06B6D4',
        roughness: 0.2,
        metalness: 0.8,
        opacity: 0.95,
        wireframe: true,
        emissive: '#06B6D4',
        emissiveIntensity: 0.5,
      },
      animation: {
        spinSpeed: [0.002, 0.006, 0.015],
        floatSpeed: 1.2,
        floatIntensity: 0.15,
      },
    },
    {
      id: 'obj-sphere-accent',
      name: 'Luminous Sphere',
      type: 'sphere',
      position: [-2.6, 1.2, -1],
      rotation: [0, 0, 0],
      scale: [0.7, 0.7, 0.7],
      material: {
        type: 'physical',
        color: '#EC4899',
        roughness: 0.1,
        metalness: 0.6,
        opacity: 0.9,
        wireframe: false,
        emissive: '#DB2777',
        emissiveIntensity: 0.3,
      },
      animation: {
        spinSpeed: [0.01, 0.01, 0],
        floatSpeed: 2.0,
        floatIntensity: 0.45,
      },
    },
    {
      id: 'obj-cube-accent',
      name: 'Geometric Monolith',
      type: 'cube',
      position: [2.8, -1.0, -0.5],
      rotation: [0.5, 0.5, 0],
      scale: [0.85, 0.85, 0.85],
      material: {
        type: 'standard',
        color: '#F59E0B',
        roughness: 0.3,
        metalness: 0.7,
        opacity: 1.0,
        wireframe: false,
        emissive: '#D97706',
        emissiveIntensity: 0.2,
      },
      animation: {
        spinSpeed: [0.008, 0.008, 0.004],
        floatSpeed: 1.8,
        floatIntensity: 0.25,
      },
    },
  ],
};
