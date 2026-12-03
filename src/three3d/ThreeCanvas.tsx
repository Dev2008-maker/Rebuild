import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ThreeDSceneConfig, ThreeDObject } from '../types/threeDModel';

interface ThreeCanvasProps {
  sceneConfig: ThreeDSceneConfig;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  readOnly?: boolean;
}

export default function ThreeCanvas({
  sceneConfig,
  selectedObjectId,
  onSelectObject,
  readOnly = false,
}: ThreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Keep latest props in refs to avoid tearing down the Three.js scene on every slider change
  const sceneConfigRef = useRef(sceneConfig);
  const selectedObjectIdRef = useRef(selectedObjectId);
  const onSelectObjectRef = useRef(onSelectObject);

  useEffect(() => {
    sceneConfigRef.current = sceneConfig;
    selectedObjectIdRef.current = selectedObjectId;
    onSelectObjectRef.current = onSelectObject;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(sceneConfigRef.current.backgroundColor);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(...sceneConfigRef.current.cameraPosition);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 2. Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 25;
    controls.minDistance = 2;

    // 3. Lighting
    const ambientLight = new THREE.AmbientLight(
      sceneConfigRef.current.ambientLightColor,
      sceneConfigRef.current.ambientLightIntensity
    );
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(
      sceneConfigRef.current.directionalLightColor,
      sceneConfigRef.current.directionalLightIntensity
    );
    directionalLight.position.set(...sceneConfigRef.current.directionalLightPosition);
    scene.add(directionalLight);

    const accentPointLight = new THREE.PointLight(0xa855f7, 2, 15);
    accentPointLight.position.set(-4, 3, 2);
    scene.add(accentPointLight);

    // 4. Grid Helper
    let gridHelper: THREE.GridHelper | null = null;
    if (sceneConfigRef.current.showGrid && !readOnly) {
      gridHelper = new THREE.GridHelper(16, 16, 0x6d28d9, 0x27272a);
      gridHelper.position.y = -2.5;
      scene.add(gridHelper);
    }

    // 5. Mesh Creation Helper
    const meshMap = new Map<string, THREE.Mesh>();
    const meshBasePositions = new Map<string, [number, number, number]>();

    function createMaterial(obj: ThreeDObject): THREE.Material {
      const mat = obj.material;
      switch (mat.type) {
        case 'wireframe':
          return new THREE.MeshBasicMaterial({
            color: mat.color,
            wireframe: true,
          });
        case 'physical':
          return new THREE.MeshPhysicalMaterial({
            color: mat.color,
            roughness: mat.roughness,
            metalness: mat.metalness,
            transmission: 0.6,
            transparent: true,
            opacity: mat.opacity,
            wireframe: mat.wireframe,
            emissive: mat.emissive,
            emissiveIntensity: mat.emissiveIntensity,
          });
        case 'hologram':
          return new THREE.MeshPhysicalMaterial({
            color: mat.color,
            emissive: mat.emissive,
            emissiveIntensity: mat.emissiveIntensity,
            roughness: 0.1,
            metalness: 0.35,
            transmission: 0.55,
            transparent: true,
            opacity: mat.opacity,
            wireframe: mat.wireframe,
          });
        case 'standard':
        default:
          return new THREE.MeshStandardMaterial({
            color: mat.color,
            roughness: mat.roughness,
            metalness: mat.metalness,
            transparent: mat.opacity < 1,
            opacity: mat.opacity,
            wireframe: mat.wireframe,
            emissive: mat.emissive,
            emissiveIntensity: mat.emissiveIntensity,
          });
      }
    }

    function createGeometry(obj: ThreeDObject): THREE.BufferGeometry {
      switch (obj.type) {
        case 'sphere':
          return new THREE.SphereGeometry(1, 36, 36);
        case 'cube':
          return new THREE.BoxGeometry(1.4, 1.4, 1.4);
        case 'torus':
          return new THREE.TorusGeometry(1.2, 0.35, 24, 64);
        case 'hologram':
          return new THREE.IcosahedronGeometry(1.3, 1);
        case 'text': {
          // Render a crisp spatial plane with canvas-drawn typography
          const textCanvas = document.createElement('canvas');
          textCanvas.width = 512;
          textCanvas.height = 128;
          const ctx = textCanvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = 'rgba(0,0,0,0)';
            ctx.fillRect(0, 0, 512, 128);
            ctx.font = `bold ${obj.textConfig?.fontSize || 36}px Inter, sans-serif`;
            ctx.fillStyle = obj.textConfig?.color || '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(obj.textConfig?.text || 'SPATIAL 3D', 256, 64);
          }
          const texture = new THREE.CanvasTexture(textCanvas);
          const mat = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide,
          });
          const geo = new THREE.PlaneGeometry(3.5, 0.9);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.userData.isTextPlane = true;
          return geo;
        }
        default:
          return new THREE.BoxGeometry(1, 1, 1);
      }
    }

    function syncSceneMeshes(cfg: ThreeDSceneConfig) {
      // Remove stale meshes
      const currentIds = new Set(cfg.objects.map((o) => o.id));
      for (const [id, mesh] of meshMap.entries()) {
        if (!currentIds.has(id)) {
          scene.remove(mesh);
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
          meshMap.delete(id);
          meshBasePositions.delete(id);
        }
      }

      // Add or update meshes
      cfg.objects.forEach((obj) => {
        let mesh = meshMap.get(obj.id);
        if (!mesh) {
          const geo = createGeometry(obj);
          const mat = createMaterial(obj);
          mesh = new THREE.Mesh(geo, mat);
          mesh.userData.id = obj.id;
          scene.add(mesh);
          meshMap.set(obj.id, mesh);
        } else {
          // Update material if changed
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
          mesh.material = createMaterial(obj);
        }

        // Apply transforms
        mesh.position.set(...obj.position);
        mesh.rotation.set(...obj.rotation);
        mesh.scale.set(...obj.scale);
        meshBasePositions.set(obj.id, [...obj.position]);
      });
    }

    syncSceneMeshes(sceneConfigRef.current);

    // 6. Selection Box Helper
    let selectionBox: THREE.BoxHelper | null = null;
    function updateSelectionHighlight(selId: string | null) {
      if (selectionBox) {
        scene.remove(selectionBox);
        selectionBox.geometry.dispose();
        selectionBox = null;
      }
      if (selId && !readOnly) {
        const selMesh = meshMap.get(selId);
        if (selMesh) {
          selectionBox = new THREE.BoxHelper(selMesh, 0xc084fc);
          scene.add(selectionBox);
        }
      }
    }
    updateSelectionHighlight(selectedObjectIdRef.current);

    // 7. Raycasting Click-to-Select
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let pointerDownTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    function onPointerDown(e: MouseEvent) {
      pointerDownTime = performance.now();
      pointerDownPos = { x: e.clientX, y: e.clientY };
    }

    function onPointerUp(e: MouseEvent) {
      if (readOnly) return;
      const duration = performance.now() - pointerDownTime;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);

      // Only trigger selection on crisp click (ignore camera orbit drags)
      if (duration > 350 || dist > 6) return;

      const rect = canvas!.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = Array.from(meshMap.values());
      const intersects = raycaster.intersectObjects(meshes, false);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        const hitId = hit.userData.id;
        if (hitId) {
          onSelectObjectRef.current(hitId);
        }
      } else {
        onSelectObjectRef.current(null);
      }
    }

    canvas.addEventListener('mousedown', onPointerDown);
    canvas.addEventListener('mouseup', onPointerUp);

    // 8. Animation Loop
    const clock = new THREE.Clock();
    let animFrameId: number;

    function animate() {
      animFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();
      const cfg = sceneConfigRef.current;

      controls.update();

      // Kinetic object animation
      if (cfg.isPlaying) {
        cfg.objects.forEach((obj) => {
          const mesh = meshMap.get(obj.id);
          const basePos = meshBasePositions.get(obj.id);
          if (mesh && basePos) {
            // Spin
            mesh.rotation.x += obj.animation.spinSpeed[0];
            mesh.rotation.y += obj.animation.spinSpeed[1];
            mesh.rotation.z += obj.animation.spinSpeed[2];

            // Float
            const floatOffset =
              Math.sin(elapsedTime * obj.animation.floatSpeed) * obj.animation.floatIntensity;
            mesh.position.y = basePos[1] + floatOffset;
          }
        });
      }

      // Update selection bounding helper if active
      if (selectionBox) {
        selectionBox.update();
      }

      renderer.render(scene, camera);
    }
    animate();

    // 9. Resize Handling
    function handleResize() {
      if (!container) return;
      const newWidth = container.clientWidth || 800;
      const newHeight = container.clientHeight || 600;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    }
    window.addEventListener('resize', handleResize);

    // 10. Update on prop changes
    const interval = setInterval(() => {
      // Dynamic color/lighting updates
      const latestCfg = sceneConfigRef.current;
      scene.background = new THREE.Color(latestCfg.backgroundColor);
      ambientLight.color.set(latestCfg.ambientLightColor);
      ambientLight.intensity = latestCfg.ambientLightIntensity;
      directionalLight.color.set(latestCfg.directionalLightColor);
      directionalLight.intensity = latestCfg.directionalLightIntensity;

      // Sync grid helper
      if (gridHelper) {
        gridHelper.visible = latestCfg.showGrid && !readOnly;
      }

      syncSceneMeshes(latestCfg);
      updateSelectionHighlight(selectedObjectIdRef.current);
    }, 100);

    return () => {
      clearInterval(interval);
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousedown', onPointerDown);
      canvas.removeEventListener('mouseup', onPointerUp);

      controls.dispose();
      renderer.dispose();
      scene.clear();
    };
  }, [readOnly]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden select-none bg-[#09090D]">
      <canvas ref={canvasRef} className="h-full w-full block cursor-grab active:cursor-grabbing" />

      {/* Editorial Typography & Spatial Headline Overlay */}
      {sceneConfig.overlayTypography.enabled && (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 sm:p-12 z-10">
          <div>
            <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-950/40 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300 shadow-xs backdrop-blur-md">
              {sceneConfig.overlayTypography.badge}
            </span>
          </div>

          <div className="max-w-xl">
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.08] drop-shadow-md">
              {sceneConfig.overlayTypography.headline}
            </h1>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-zinc-300/90 max-w-lg drop-shadow-sm">
              {sceneConfig.overlayTypography.description}
            </p>
            {sceneConfig.overlayTypography.buttonText && (
              <div className="mt-5 pointer-events-auto">
                <a
                  href={sceneConfig.overlayTypography.buttonUrl || '#'}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#06B6D4] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:scale-105 transition-transform"
                >
                  <span>{sceneConfig.overlayTypography.buttonText}</span>
                  <span>→</span>
                </a>
              </div>
            )}
          </div>

          {/* Orbit Navigation Hint */}
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
            <span>🖱️ Left Click + Drag: Orbit Camera</span>
            <span>Right Click: Pan • Scroll: Zoom</span>
          </div>
        </div>
      )}
    </div>
  );
}
