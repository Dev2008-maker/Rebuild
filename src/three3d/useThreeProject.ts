import { useState, useEffect, useCallback } from 'react';
import {
  type ThreeDSceneConfig,
  type ThreeDObject,
  type ThreeDObjectType,
  DEFAULT_STARTER_3D_SCENE,
} from '../types/threeDModel';

const STORAGE_KEY = 'vf_3d_project_data';

export function useThreeProject() {
  const [sceneConfig, setSceneConfig] = useState<ThreeDSceneConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.objects)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not load saved 3D scene from localStorage:', e);
    }
    return DEFAULT_STARTER_3D_SCENE;
  });

  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(
    sceneConfig.objects[0]?.id || null
  );

  // Auto-save on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sceneConfig));
    } catch (e) {
      console.warn('Could not save 3D scene to localStorage:', e);
    }
  }, [sceneConfig]);

  const selectedObject = sceneConfig.objects.find((o) => o.id === selectedObjectId) || null;

  const addObject = useCallback((type: ThreeDObjectType) => {
    const count = sceneConfig.objects.filter((o) => o.type === type).length + 1;
    const id = `obj-${type}-${Date.now().toString(36)}`;
    const randomOffset = (Math.random() - 0.5) * 3;

    let newObj: ThreeDObject;
    switch (type) {
      case 'sphere':
        newObj = {
          id,
          name: `3D Sphere #${count}`,
          type: 'sphere',
          position: [randomOffset, 0, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          material: {
            type: 'physical',
            color: '#8B5CF6',
            roughness: 0.15,
            metalness: 0.4,
            opacity: 1,
            wireframe: false,
            emissive: '#000000',
            emissiveIntensity: 0,
          },
          animation: {
            spinSpeed: [0.005, 0.01, 0],
            floatSpeed: 1.5,
            floatIntensity: 0.3,
          },
        };
        break;

      case 'cube':
        newObj = {
          id,
          name: `3D Cube #${count}`,
          type: 'cube',
          position: [randomOffset, 0, 0],
          rotation: [0.4, 0.4, 0],
          scale: [1, 1, 1],
          material: {
            type: 'standard',
            color: '#3B82F6',
            roughness: 0.3,
            metalness: 0.6,
            opacity: 1,
            wireframe: false,
            emissive: '#000000',
            emissiveIntensity: 0,
          },
          animation: {
            spinSpeed: [0.008, 0.012, 0.004],
            floatSpeed: 1.4,
            floatIntensity: 0.25,
          },
        };
        break;

      case 'torus':
        newObj = {
          id,
          name: `3D Torus #${count}`,
          type: 'torus',
          position: [randomOffset, 0, 0],
          rotation: [1.2, 0, 0],
          scale: [1, 1, 1],
          material: {
            type: 'standard',
            color: '#06B6D4',
            roughness: 0.2,
            metalness: 0.8,
            opacity: 1,
            wireframe: true,
            emissive: '#06B6D4',
            emissiveIntensity: 0.4,
          },
          animation: {
            spinSpeed: [0.004, 0.008, 0.015],
            floatSpeed: 1.2,
            floatIntensity: 0.2,
          },
        };
        break;

      case 'hologram':
        newObj = {
          id,
          name: `Holographic Gem #${count}`,
          type: 'hologram',
          position: [randomOffset, 0.2, 0],
          rotation: [0.3, 0.5, 0],
          scale: [1.2, 1.2, 1.2],
          material: {
            type: 'hologram',
            color: '#EC4899',
            roughness: 0.1,
            metalness: 0.3,
            opacity: 0.85,
            wireframe: false,
            emissive: '#8B5CF6',
            emissiveIntensity: 0.5,
          },
          animation: {
            spinSpeed: [0.006, 0.014, 0.003],
            floatSpeed: 1.6,
            floatIntensity: 0.35,
          },
        };
        break;

      case 'text':
      default:
        newObj = {
          id,
          name: `3D Spatial Text #${count}`,
          type: 'text',
          position: [0, randomOffset * 0.5, 1],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          material: {
            type: 'standard',
            color: '#FFFFFF',
            roughness: 0.5,
            metalness: 0,
            opacity: 1,
            wireframe: false,
            emissive: '#000000',
            emissiveIntensity: 0,
          },
          animation: {
            spinSpeed: [0, 0, 0],
            floatSpeed: 1.0,
            floatIntensity: 0.1,
          },
          textConfig: {
            text: 'REBUILD 3D',
            fontSize: 40,
            color: '#FFFFFF',
            isHeadline: true,
          },
        };
        break;
    }

    setSceneConfig((prev) => ({
      ...prev,
      objects: [...prev.objects, newObj],
    }));
    setSelectedObjectId(id);
  }, [sceneConfig.objects]);

  const updateObject = useCallback((id: string, partial: Partial<ThreeDObject>) => {
    setSceneConfig((prev) => ({
      ...prev,
      objects: prev.objects.map((obj) =>
        obj.id === id ? { ...obj, ...partial } : obj
      ),
    }));
  }, []);

  const removeObject = useCallback((id: string) => {
    setSceneConfig((prev) => ({
      ...prev,
      objects: prev.objects.filter((obj) => obj.id !== id),
    }));
    setSelectedObjectId((prev) => (prev === id ? null : prev));
  }, []);

  const duplicateObject = useCallback((id: string) => {
    setSceneConfig((prev) => {
      const target = prev.objects.find((o) => o.id === id);
      if (!target) return prev;

      const newId = `obj-${target.type}-${Date.now().toString(36)}`;
      const clone: ThreeDObject = {
        ...JSON.parse(JSON.stringify(target)),
        id: newId,
        name: `${target.name} (Copy)`,
        position: [
          target.position[0] + 0.6,
          target.position[1] + 0.3,
          target.position[2] + 0.2,
        ],
      };

      return {
        ...prev,
        objects: [...prev.objects, clone],
      };
    });
  }, []);

  const updateSceneConfig = useCallback((partial: Partial<ThreeDSceneConfig>) => {
    setSceneConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const togglePlayPause = useCallback(() => {
    setSceneConfig((prev) => ({ ...prev, isPlaying: !prev.isPlaying }));
  }, []);

  const applyPreset = useCallback((preset: 'agency' | 'web3' | 'minimal') => {
    if (preset === 'agency') {
      setSceneConfig({
        id: `scene-agency-${Date.now().toString(36)}`,
        name: 'Dotlinecode Agency Studio',
        backgroundColor: '#F8FAFC',
        ambientLightColor: '#FFFFFF',
        ambientLightIntensity: 1.2,
        directionalLightColor: '#7C3AED',
        directionalLightIntensity: 2.5,
        directionalLightPosition: [6, 8, 5],
        showGrid: false,
        isPlaying: true,
        cameraPosition: [0, 1.2, 6.5],
        overlayTypography: {
          enabled: true,
          badge: 'DOTLINECODE INSPIRED • DIGITAL CREATIVE',
          headline: 'We engineer experiences beyond the second dimension.',
          description: 'A bespoke fusion of tactile typography, real-time WebGL aesthetics and spatial storytelling.',
          buttonText: 'View Studio Work',
          buttonUrl: '#work',
        },
        objects: [
          {
            id: 'agency-gem',
            name: 'Floating Holographic Crystal',
            type: 'hologram',
            position: [0, 0, 0],
            rotation: [0.2, 0.4, 0],
            scale: [1.2, 1.2, 1.2],
            material: {
              type: 'hologram',
              color: '#6D28D9',
              roughness: 0.1,
              metalness: 0.2,
              opacity: 0.9,
              wireframe: false,
              emissive: '#06B6D4',
              emissiveIntensity: 0.3,
            },
            animation: {
              spinSpeed: [0.005, 0.012, 0.003],
              floatSpeed: 1.4,
              floatIntensity: 0.3,
            },
          },
          {
            id: 'agency-torus',
            name: 'Editorial Cyber Ring',
            type: 'torus',
            position: [0, -0.3, 0],
            rotation: [1.1, 0, 0],
            scale: [1.6, 1.6, 1.6],
            material: {
              type: 'standard',
              color: '#3B82F6',
              roughness: 0.2,
              metalness: 0.7,
              opacity: 0.85,
              wireframe: true,
              emissive: '#6366F1',
              emissiveIntensity: 0.2,
            },
            animation: {
              spinSpeed: [0.003, 0.007, 0.01],
              floatSpeed: 1.1,
              floatIntensity: 0.15,
            },
          },
          {
            id: 'agency-sphere',
            name: 'Pearl Sphere',
            type: 'sphere',
            position: [-2.4, 1.2, -0.8],
            rotation: [0, 0, 0],
            scale: [0.75, 0.75, 0.75],
            material: {
              type: 'physical',
              color: '#F43F5E',
              roughness: 0.15,
              metalness: 0.5,
              opacity: 0.95,
              wireframe: false,
              emissive: '#E11D48',
              emissiveIntensity: 0.2,
            },
            animation: {
              spinSpeed: [0.01, 0.01, 0],
              floatSpeed: 1.8,
              floatIntensity: 0.35,
            },
          },
        ],
      });
      setSelectedObjectId('agency-gem');
    } else if (preset === 'web3') {
      setSceneConfig({
        id: `scene-web3-${Date.now().toString(36)}`,
        name: 'ChainGPT Cyber Web3',
        backgroundColor: '#050508',
        ambientLightColor: '#10B981',
        ambientLightIntensity: 0.8,
        directionalLightColor: '#06B6D4',
        directionalLightIntensity: 3.2,
        directionalLightPosition: [4, 7, 7],
        showGrid: true,
        isPlaying: true,
        cameraPosition: [0, 1.5, 7.5],
        overlayTypography: {
          enabled: true,
          badge: 'CHAINGPT INSPIRED • NEURAL WEB3 ENGINE',
          headline: 'Decentralized spatial intelligence meets generative WebGL.',
          description: 'High-frequency real-time 3D telemetry, quantum node geometry, and cybernetic kinetics.',
          buttonText: 'Launch Terminal',
          buttonUrl: '#terminal',
        },
        objects: [
          {
            id: 'web3-torus',
            name: 'Cyber Torus Ring',
            type: 'torus',
            position: [0, 0, 0],
            rotation: [1.2, 0.4, 0],
            scale: [1.6, 1.6, 1.6],
            material: {
              type: 'standard',
              color: '#06B6D4',
              roughness: 0.1,
              metalness: 0.9,
              opacity: 1,
              wireframe: true,
              emissive: '#06B6D4',
              emissiveIntensity: 0.7,
            },
            animation: {
              spinSpeed: [0.003, 0.008, 0.018],
              floatSpeed: 1.3,
              floatIntensity: 0.25,
            },
          },
          {
            id: 'web3-crystal',
            name: 'Quantum Icosahedron Core',
            type: 'hologram',
            position: [0, 0, 0],
            rotation: [0, 0, 0],
            scale: [0.9, 0.9, 0.9],
            material: {
              type: 'hologram',
              color: '#8B5CF6',
              roughness: 0.2,
              metalness: 0.4,
              opacity: 0.88,
              wireframe: false,
              emissive: '#A855F7',
              emissiveIntensity: 0.6,
            },
            animation: {
              spinSpeed: [0.01, 0.015, 0.005],
              floatSpeed: 1.5,
              floatIntensity: 0.2,
            },
          },
          {
            id: 'web3-node',
            name: 'Satellite Node',
            type: 'sphere',
            position: [2.8, 1.1, -0.5],
            rotation: [0, 0, 0],
            scale: [0.55, 0.55, 0.55],
            material: {
              type: 'physical',
              color: '#10B981',
              roughness: 0.2,
              metalness: 0.8,
              opacity: 1,
              wireframe: false,
              emissive: '#10B981',
              emissiveIntensity: 0.5,
            },
            animation: {
              spinSpeed: [0.012, 0.012, 0],
              floatSpeed: 2.2,
              floatIntensity: 0.4,
            },
          },
        ],
      });
      setSelectedObjectId('web3-torus');
    } else {
      // Minimal
      setSceneConfig({
        id: `scene-minimal-${Date.now().toString(36)}`,
        name: 'Bauhaus Minimal Studio',
        backgroundColor: '#18181B',
        ambientLightColor: '#FFFFFF',
        ambientLightIntensity: 1.0,
        directionalLightColor: '#F59E0B',
        directionalLightIntensity: 2.0,
        directionalLightPosition: [5, 5, 5],
        showGrid: false,
        isPlaying: true,
        cameraPosition: [0, 1.0, 6.0],
        overlayTypography: {
          enabled: true,
          badge: 'BAUHAUS MINIMAL • ARCHITECTURAL FORM',
          headline: 'Form follows spatial kinetic equilibrium.',
          description: 'Pure geometry, disciplined lighting, and tactile physical materials.',
          buttonText: 'Read Manifesto',
          buttonUrl: '#manifesto',
        },
        objects: [
          {
            id: 'min-cube',
            name: 'Monolithic Cube',
            type: 'cube',
            position: [0, 0, 0],
            rotation: [0.6, 0.6, 0],
            scale: [1.2, 1.2, 1.2],
            material: {
              type: 'standard',
              color: '#F59E0B',
              roughness: 0.4,
              metalness: 0.6,
              opacity: 1,
              wireframe: false,
              emissive: '#B45309',
              emissiveIntensity: 0.2,
            },
            animation: {
              spinSpeed: [0.006, 0.008, 0.002],
              floatSpeed: 1.2,
              floatIntensity: 0.2,
            },
          },
          {
            id: 'min-ring',
            name: 'Orbiting Disc',
            type: 'torus',
            position: [0, 0, 0],
            rotation: [1.57, 0, 0],
            scale: [1.8, 1.8, 1.8],
            material: {
              type: 'standard',
              color: '#FFFFFF',
              roughness: 0.2,
              metalness: 0.3,
              opacity: 0.7,
              wireframe: true,
              emissive: '#FFFFFF',
              emissiveIntensity: 0.1,
            },
            animation: {
              spinSpeed: [0, 0, 0.01],
              floatSpeed: 1.0,
              floatIntensity: 0.1,
            },
          },
        ],
      });
      setSelectedObjectId('min-cube');
    }
  }, []);

  const resetToStarterScene = useCallback(() => {
    setSceneConfig(DEFAULT_STARTER_3D_SCENE);
    setSelectedObjectId(DEFAULT_STARTER_3D_SCENE.objects[0]?.id || null);
  }, []);

  const clearScene = useCallback(() => {
    setSceneConfig((prev) => ({ ...prev, objects: [] }));
    setSelectedObjectId(null);
  }, []);

  return {
    sceneConfig,
    selectedObjectId,
    selectedObject,
    setSelectedObjectId,
    addObject,
    updateObject,
    removeObject,
    duplicateObject,
    updateSceneConfig,
    togglePlayPause,
    applyPreset,
    resetToStarterScene,
    clearScene,
  };
}
