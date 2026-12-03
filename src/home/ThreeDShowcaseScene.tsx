import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type MaterialMode = 'glass' | 'metal' | 'wireframe';

interface ThreeDShowcaseSceneProps {
  materialMode: MaterialMode;
  className?: string;
}

/**
 * Interactive Three.js WebGL showcase for Section 05:
 * - Real 3D geometry (faceted prism + orbital torus knot + structural ring)
 * - Switchable PBR Glass, Brushed Metallic, and Wireframe materials
 * - Soft directional shadow casting onto a matte floor
 * - OrbitControls (drag to rotate, zoom disabled to preserve page scroll)
 * - IntersectionObserver offscreen pause, DPR cap, full disposal, reduced-motion & WebGL fallback
 */
export default function ThreeDShowcaseScene({
  materialMode,
  className = '',
}: ThreeDShowcaseSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const materialModeRef = useRef<MaterialMode>(materialMode);
  const applyMaterialRef = useRef<((mode: MaterialMode) => void) | null>(null);

  useEffect(() => {
    materialModeRef.current = materialMode;
    applyMaterialRef.current?.(materialMode);
  }, [materialMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      container.innerHTML =
        '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#A1A1AA;font-size:12px;font-family:monospace;">WebGL 3D showcase unavailable</div>';
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1015');

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0.4, 1.55, 4.6);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // Studio Lighting
    const hemiLight = new THREE.HemisphereLight('#F4F4F5', '#18181B', 1.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.6);
    keyLight.position.set(3.5, 5.5, 4.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#8B5CF6', 1.8);
    rimLight.position.set(-4.0, 2.0, -3.5);
    scene.add(rimLight);

    // Matte floor + shadow catcher + architectural grid
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.45 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.45;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(10, 20, '#27272A', '#18181B');
    grid.position.y = -1.46;
    scene.add(grid);

    // Geometry Assembly
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    const knotGeo = new THREE.TorusKnotGeometry(0.74, 0.22, 160, 28);
    const ringGeo = new THREE.TorusGeometry(1.52, 0.032, 24, 128);
    const coreGeo = new THREE.OctahedronGeometry(0.38, 0);

    // Materials created once and cleanly disposed
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#F4F4F5',
      metalness: 0.05,
      roughness: 0.08,
      transmission: 0.72,
      transparent: true,
      opacity: 0.85,
      ior: 1.5,
      thickness: 0.85,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    });

    const metalMat = new THREE.MeshStandardMaterial({
      color: '#D4D4D8',
      metalness: 0.92,
      roughness: 0.18,
    });

    const wireMat = new THREE.MeshBasicMaterial({
      color: '#A78BFA',
      wireframe: true,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#8B5CF6',
      metalness: 0.75,
      roughness: 0.2,
    });

    const ringMat = new THREE.MeshStandardMaterial({
      color: '#71717A',
      metalness: 0.85,
      roughness: 0.25,
    });

    const knotMesh: THREE.Mesh<THREE.TorusKnotGeometry, THREE.Material> = new THREE.Mesh(
      knotGeo,
      glassMat
    );
    knotMesh.castShadow = true;
    heroGroup.add(knotMesh);

    const coreMesh: THREE.Mesh<THREE.OctahedronGeometry, THREE.Material> = new THREE.Mesh(
      coreGeo,
      accentMat
    );
    coreMesh.castShadow = true;
    heroGroup.add(coreMesh);

    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.set(Math.PI * 0.38, Math.PI * 0.14, 0);
    ringMesh.castShadow = true;
    heroGroup.add(ringMesh);

    const applyMaterial = (mode: MaterialMode) => {
      if (mode === 'glass') {
        knotMesh.material = glassMat;
        coreMesh.material = accentMat;
      } else if (mode === 'metal') {
        knotMesh.material = metalMat;
        coreMesh.material = accentMat;
      } else {
        knotMesh.material = wireMat;
        coreMesh.material = wireMat;
      }
    };
    applyMaterialRef.current = applyMaterial;
    applyMaterial(materialModeRef.current);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.1;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      controls.autoRotate = false;
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0 && renderer) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let isVisible = true;
    let rafId = 0;
    const startTimeMs = performance.now();

    const renderFrame = () => {
      if (!renderer) return;
      const t = (performance.now() - startTimeMs) * 0.001;
      if (!prefersReducedMotion) {
        knotMesh.rotation.y = t * 0.25;
        coreMesh.rotation.x = -t * 0.4;
        ringMesh.rotation.z = t * 0.16;
      }
      controls.update();
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      renderFrame();
      rafId = requestAnimationFrame(tick);
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isVisible = entry.isIntersecting;
          if (isVisible && !rafId) {
            rafId = requestAnimationFrame(tick);
          } else if (!isVisible && rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(container);

    renderFrame();
    rafId = requestAnimationFrame(tick);

    return () => {
      applyMaterialRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      controls.dispose();
      knotGeo.dispose();
      ringGeo.dispose();
      coreGeo.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      glassMat.dispose();
      metalMat.dispose();
      wireMat.dispose();
      accentMat.dispose();
      ringMat.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive Three.js 3D material and lighting showcase"
      className={`relative overflow-hidden bg-[#0E1015] ${className}`}
    />
  );
}
