import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface ThreeMiniPreviewProps {
  className?: string;
}

/**
 * Lightweight, lazy-loaded Three.js WebGL stage displaying real physical
 * glass + metallic geometry with soft studio lighting and OrbitControls.
 */
export default function ThreeMiniPreview({ className = '' }: ThreeMiniPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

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
        '<div style="height:100%;width:100%;display:flex;align-items:center;justify-content:center;color:#A1A1AA;font-size:12px;font-family:monospace;">WebGL preview unavailable</div>';
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 220;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141417');

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 4.2);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // Soft studio & environment lighting
    const hemiLight = new THREE.HemisphereLight('#F4F4F5', '#27272A', 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.2);
    keyLight.position.set(3.5, 5, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#A78BFA', 1.4);
    rimLight.position.set(-4, 2.5, -3);
    scene.add(rimLight);

    // Subtle ground plane to catch soft shadow
    const floorGeo = new THREE.PlaneGeometry(14, 14);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.35 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(8, 16, '#27272A', '#1F1F23');
    grid.position.y = -1.25;
    scene.add(grid);

    // Real physical glass core + brushed metallic orbital torus knot
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const knotGeo = new THREE.TorusKnotGeometry(0.68, 0.2, 128, 24);
    const metallicMat = new THREE.MeshStandardMaterial({
      color: '#6D28D9',
      metalness: 0.82,
      roughness: 0.22,
    });
    const knotMesh = new THREE.Mesh(knotGeo, metallicMat);
    knotMesh.castShadow = true;
    coreGroup.add(knotMesh);

    const glassShellGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#E4E4E7',
      metalness: 0.05,
      roughness: 0.12,
      transmission: 0.65,
      transparent: true,
      opacity: 0.38,
      ior: 1.45,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });
    const glassShell = new THREE.Mesh(glassShellGeo, glassMat);
    coreGroup.add(glassShell);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;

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

    let rafId = 0;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      controls.autoRotate = false;
    }

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!prefersReducedMotion) {
        knotMesh.rotation.y += 0.004;
        glassShell.rotation.x -= 0.002;
      }
      controls.update();
      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      knotGeo.dispose();
      metallicMat.dispose();
      glassShellGeo.dispose();
      glassMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive Three.js WebGL 3D preview"
      className={`relative overflow-hidden bg-[#141417] ${className}`}
    />
  );
}
