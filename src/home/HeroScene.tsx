import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface HeroSceneProps {
  theme: 'dark' | 'light';
  className?: string;
}

/**
 * Draws a rounded rectangle path on a 2D canvas context.
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Renders the Website Studio desktop screen texture onto a 2D canvas,
 * alternating smoothly between two realistic website designs.
 */
function paintDesktopEditorScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  slideProgress: number
) {
  const showDarkSite = slideProgress >= 0.5;
  ctx.clearRect(0, 0, w, h);

  // Studio Window Frame (light professional workspace)
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, w, h);

  // Top Studio Toolbar
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 57, w, 1);

  // Window dots + title
  ['#CBD5E1', '#CBD5E1', '#CBD5E1'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(28 + i * 18, 29, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#111827';
  ctx.font = '600 16px Inter, system-ui, sans-serif';
  ctx.fillText('Rebuild — Website Studio', 94, 34);

  // Mode pills in toolbar
  roundRect(ctx, 410, 14, 210, 30, 8);
  ctx.fillStyle = '#F1F5F9';
  ctx.fill();
  roundRect(ctx, 414, 17, 100, 24, 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = '#6D28D9';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('Website', 438, 34);
  ctx.fillStyle = '#64748B';
  ctx.fillText('Mobile', 540, 34);

  // Export CTA on toolbar right
  roundRect(ctx, w - 148, 14, 124, 30, 7);
  ctx.fillStyle = '#6D28D9';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('Export ZIP', w - 118, 34);

  // Left Blocks Sidebar
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 58, 190, h - 58);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(189, 58, 1, h - 58);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText('COMPONENTS', 20, 90);

  const blocks = ['Navbar', 'Hero', 'Grid', 'Pricing', 'Card', 'Form'];
  blocks.forEach((lbl, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 18 + col * 80;
    const by = 108 + row * 62;
    roundRect(ctx, bx, by, 72, 50, 7);
    ctx.fillStyle = idx === 1 ? '#F5F3FF' : '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = idx === 1 ? '#8B5CF6' : '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = idx === 1 ? '#6D28D9' : '#334155';
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.fillText(lbl, bx + 14, by + 30);
  });

  // Right Inspector Sidebar
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(w - 200, 58, 200, h - 58);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(w - 200, 58, 1, h - 58);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText('INSPECTOR', w - 180, 90);

  const props = [
    { k: 'Selection', v: showDarkSite ? 'SaaS Hero' : 'Portfolio Hero' },
    { k: 'Viewport', v: '1440 × 900' },
    { k: 'Accent', v: '#8B5CF6' },
    { k: 'Spacing', v: '64px / 24px' },
  ];
  props.forEach((p, idx) => {
    const py = 114 + idx * 72;
    ctx.fillStyle = '#64748B';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText(p.k, w - 180, py);
    roundRect(ctx, w - 180, py + 8, 160, 34, 6);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = '500 12px monospace';
    ctx.fillText(p.v, w - 168, py + 30);
  });

  // Center Editable Website Canvas
  const cx = 216;
  const cy = 84;
  const cw = w - 216 - 226;
  const ch = h - 110;

  roundRect(ctx, cx, cy, cw, ch, 10);
  ctx.fillStyle = showDarkSite ? '#0B0D12' : '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = showDarkSite ? '#292E3A' : '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Website Mini Navbar
  ctx.fillStyle = showDarkSite ? '#F8FAFC' : '#111827';
  ctx.font = '700 15px Inter, system-ui, sans-serif';
  ctx.fillText(showDarkSite ? 'KINETICS' : 'ATELIER', cx + 28, cy + 40);
  ctx.fillStyle = showDarkSite ? '#A1A1AA' : '#64748B';
  ctx.font = '500 12px Inter, system-ui, sans-serif';
  ctx.fillText('Product    Pricing    Docs', cx + cw - 190, cy + 40);

  // Website Mini Hero Copy
  ctx.fillStyle = '#8B5CF6';
  ctx.font = '600 11px monospace';
  ctx.fillText(showDarkSite ? 'CLOUD TELEMETRY v2' : 'DESIGN & ENGINEERING', cx + 28, cy + 104);

  ctx.fillStyle = showDarkSite ? '#FFFFFF' : '#111827';
  ctx.font = '700 28px Inter, system-ui, sans-serif';
  ctx.fillText(
    showDarkSite ? 'Real-time product' : 'Deliberate digital',
    cx + 28,
    cy + 144
  );
  ctx.fillText(
    showDarkSite ? 'analytics at scale.' : 'brand systems.',
    cx + 28,
    cy + 178
  );

  // Website CTA Button
  roundRect(ctx, cx + 28, cy + 206, 134, 38, 7);
  ctx.fillStyle = '#8B5CF6';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText(showDarkSite ? 'Launch App' : 'View Work', cx + 56, cy + 230);

  // Website 3-Card Row
  const cardW = (cw - 80) / 3;
  for (let i = 0; i < 3; i++) {
    const rx = cx + 28 + i * (cardW + 12);
    const ry = cy + 280;
    roundRect(ctx, rx, ry, cardW, 130, 8);
    ctx.fillStyle = showDarkSite ? '#12151C' : '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = showDarkSite ? '#292E3A' : '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(rx + 16, ry + 20, 32, 6);
    ctx.fillStyle = showDarkSite ? '#F8FAFC' : '#111827';
    ctx.font = '600 14px Inter, system-ui, sans-serif';
    ctx.fillText(
      showDarkSite ? ['99.98%', '42ms', '18.4k'][i] : ['Strategy', 'Systems', 'Web'][i],
      rx + 16,
      ry + 54
    );
    ctx.fillStyle = showDarkSite ? '#A1A1AA' : '#64748B';
    ctx.fillRect(rx + 16, ry + 76, cardW - 36, 7);
    ctx.fillRect(rx + 16, ry + 92, cardW - 56, 7);
  }

  // Selection outline around Hero
  ctx.strokeStyle = '#8B5CF6';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx + 16, cy + 76, cw - 32, 184);
}

/**
 * Renders the Mobile App Studio smartphone screen texture onto a 2D canvas,
 * alternating cleanly between two real mobile app screens.
 */
function paintMobileAppScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  slideProgress: number
) {
  const showAnalytics = slideProgress >= 0.5;
  ctx.clearRect(0, 0, w, h);

  // Screen surface
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Status bar + Dynamic island
  ctx.fillStyle = '#111827';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillText('9:41', 36, 46);
  roundRect(ctx, w / 2 - 58, 22, 116, 28, 14);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px Inter, system-ui, sans-serif';
  ctx.fillText('5G', w - 68, 46);

  // App Header
  ctx.fillStyle = '#111827';
  ctx.font = '700 28px Inter, system-ui, sans-serif';
  ctx.fillText(showAnalytics ? 'Weekly Activity' : 'Overview', 32, 118);
  ctx.fillStyle = '#6D28D9';
  ctx.font = '600 15px monospace';
  ctx.fillText(showAnalytics ? 'screen/stats' : 'screen/home', 32, 146);

  // Hero Metric Card
  roundRect(ctx, 32, 174, w - 64, 170, 22);
  ctx.fillStyle = showAnalytics ? '#6D28D9' : '#111827';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '500 16px Inter, system-ui, sans-serif';
  ctx.fillText(showAnalytics ? 'Calories Burned' : 'Total Balance', 56, 218);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px Inter, system-ui, sans-serif';
  ctx.fillText(showAnalytics ? '2,840 kcal' : '$42,890', 56, 276);
  ctx.fillStyle = showAnalytics ? '#EDE9FE' : '#A78BFA';
  ctx.font = '500 15px Inter, system-ui, sans-serif';
  ctx.fillText(showAnalytics ? '+14% vs last week' : '+4.8% this month', 56, 314);

  // Native list items
  const rows = showAnalytics
    ? [
        { t: 'Upper Body Strength', v: '45 min' },
        { t: 'Zone 2 Run', v: '32 min' },
        { t: 'Mobility Recovery', v: '18 min' },
      ]
    : [
        { t: 'Design System Sprint', v: '+$6,400' },
        { t: 'Cloud Hosting', v: '-$180' },
        { t: 'Expo Pro Workspace', v: '-$29' },
      ];

  rows.forEach((row, i) => {
    const ry = 376 + i * 88;
    roundRect(ctx, 32, ry, w - 64, 72, 16);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    ctx.fillText(row.t, 52, ry + 42);
    ctx.fillStyle = '#6D28D9';
    ctx.font = '600 17px monospace';
    ctx.fillText(row.v, w - 148, ry + 42);
  });

  // Primary Action Button
  roundRect(ctx, 32, h - 180, w - 64, 58, 14);
  ctx.fillStyle = '#6D28D9';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillText(showAnalytics ? 'Export Expo App' : 'View Activity', w / 2 - 68, h - 144);

  // Bottom Navigation Bar
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, h - 92, w, 92);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, h - 92, w, 2);
  const tabs = ['Home', 'Stats', 'Profile'];
  tabs.forEach((tab, idx) => {
    const tx = 70 + idx * 145;
    const active = (showAnalytics && idx === 1) || (!showAnalytics && idx === 0);
    ctx.fillStyle = active ? '#6D28D9' : '#64748B';
    ctx.font = '600 16px Inter, system-ui, sans-serif';
    ctx.fillText(tab, tx, h - 38);
  });
}

/**
 * Real-time Three.js 3D Product Composition:
 * - Sculpted Desktop Browser / Website Studio frame with dynamic CanvasTexture screen
 * - Sculpted Smartphone / Mobile App Studio device with dynamic CanvasTexture screen
 * - Screen transitions demonstrating website & mobile creation
 * - Soft studio lighting, subtle shadow plane, pointer parallax, offscreen pause & GPU disposal
 */
export default function HeroScene({ theme, className = '' }: HeroSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  const applyThemeRef = useRef<((t: 'dark' | 'light') => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    applyThemeRef.current?.(theme);
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      container.innerHTML =
        '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#71717A;font-size:12px;font-family:monospace;">WebGL preview unavailable</div>';
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 7.6);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // Soft studio lighting
    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#1E293B', 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.2);
    keyLight.position.set(4.5, 6, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#8B5CF6', 1.4);
    rimLight.position.set(-5, 2, 3);
    scene.add(rimLight);

    // Subtle shadow-receiving floor
    const floorGeo = new THREE.PlaneGeometry(18, 12);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.3 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.95;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle architectural grid dots/lines in background
    const gridHelper = new THREE.GridHelper(14, 24, '#292E3A', '#181B24');
    gridHelper.position.y = -1.96;
    scene.add(gridHelper);

    // Device stage group
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 1. Desktop Browser / Website Studio Device
    const desktopGroup = new THREE.Group();
    desktopGroup.position.set(-0.32, 0.14, -0.35);
    desktopGroup.rotation.set(0.06, -0.18, 0);
    stageGroup.add(desktopGroup);

    const desktopChassisGeo = new THREE.BoxGeometry(3.88, 2.46, 0.12);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: '#1E222E',
      metalness: 0.78,
      roughness: 0.24,
    });
    const desktopChassis = new THREE.Mesh(desktopChassisGeo, chassisMat);
    desktopChassis.castShadow = true;
    desktopGroup.add(desktopChassis);

    const desktopBezelGeo = new THREE.BoxGeometry(3.92, 2.5, 0.08);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: '#2F3545',
      metalness: 0.85,
      roughness: 0.2,
    });
    const desktopBezel = new THREE.Mesh(desktopBezelGeo, bezelMat);
    desktopBezel.position.z = -0.025;
    desktopGroup.add(desktopBezel);

    // Desktop Screen CanvasTexture
    const desktopCanvas = document.createElement('canvas');
    desktopCanvas.width = 1024;
    desktopCanvas.height = 640;
    const desktopCtx = desktopCanvas.getContext('2d');
    if (desktopCtx) paintDesktopEditorScreen(desktopCtx, 1024, 640, 0);

    const desktopTexture = new THREE.CanvasTexture(desktopCanvas);
    desktopTexture.colorSpace = THREE.SRGBColorSpace;
    desktopTexture.anisotropy = 4;

    const desktopScreenGeo = new THREE.PlaneGeometry(3.68, 2.26);
    const desktopScreenMat = new THREE.MeshBasicMaterial({ map: desktopTexture });
    const desktopScreen = new THREE.Mesh(desktopScreenGeo, desktopScreenMat);
    desktopScreen.position.z = 0.064;
    desktopGroup.add(desktopScreen);

    // 2. Smartphone / Mobile App Studio Device
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(1.68, -0.34, 0.72);
    phoneGroup.rotation.set(-0.04, -0.32, 0.03);
    stageGroup.add(phoneGroup);

    const phoneChassisGeo = new THREE.BoxGeometry(1.16, 2.34, 0.11);
    const phoneChassis = new THREE.Mesh(phoneChassisGeo, chassisMat);
    phoneChassis.castShadow = true;
    phoneGroup.add(phoneChassis);

    const phoneTrimGeo = new THREE.BoxGeometry(1.2, 2.38, 0.06);
    const phoneTrim = new THREE.Mesh(phoneTrimGeo, bezelMat);
    phoneTrim.position.z = -0.025;
    phoneGroup.add(phoneTrim);

    // Mobile Screen CanvasTexture
    const phoneCanvas = document.createElement('canvas');
    phoneCanvas.width = 512;
    phoneCanvas.height = 1024;
    const phoneCtx = phoneCanvas.getContext('2d');
    if (phoneCtx) paintMobileAppScreen(phoneCtx, 512, 1024, 0);

    const phoneTexture = new THREE.CanvasTexture(phoneCanvas);
    phoneTexture.colorSpace = THREE.SRGBColorSpace;
    phoneTexture.anisotropy = 4;

    const phoneScreenGeo = new THREE.PlaneGeometry(1.04, 2.2);
    const phoneScreenMat = new THREE.MeshBasicMaterial({ map: phoneTexture });
    const phoneScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
    phoneScreen.position.z = 0.058;
    phoneGroup.add(phoneScreen);

    // Theme adaptation for grid/floor shadow
    const applyTheme = (t: 'dark' | 'light') => {
      if (t === 'light') {
        gridHelper.visible = false;
        floorMat.opacity = 0.14;
      } else {
        gridHelper.visible = true;
        floorMat.opacity = 0.35;
      }
    };
    applyThemeRef.current = applyTheme;
    applyTheme(themeRef.current);

    // Responsive framing
    const applyLayout = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer?.setSize(w, h);
      if (w >= 960) {
        stageGroup.position.set(1.55, 0.05, 0);
        stageGroup.scale.setScalar(1.0);
      } else {
        stageGroup.position.set(-0.15, -0.55, 0);
        stageGroup.scale.setScalar(0.72);
      }
    };
    applyLayout(width, height);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          applyLayout(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Pointer-responsive movement
    let targetPtrX = 0;
    let targetPtrY = 0;
    let currentPtrX = 0;
    let currentPtrY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetPtrX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPtrY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let isVisible = true;
    let rafId = 0;
    const startTimeMs = performance.now();
    let lastSlideState = false;

    const renderFrame = () => {
      if (!renderer) return;
      const elapsed = (performance.now() - startTimeMs) * 0.001;

      if (!prefersReducedMotion) {
        currentPtrX += (targetPtrX - currentPtrX) * 0.05;
        currentPtrY += (targetPtrY - currentPtrY) * 0.05;

        // Smooth ambient float & pointer tilt
        desktopGroup.position.y = 0.14 + Math.sin(elapsed * 0.85) * 0.06;
        phoneGroup.position.y = -0.34 + Math.cos(elapsed * 0.95) * 0.07;

        stageGroup.rotation.y = currentPtrX * 0.16;
        stageGroup.rotation.x = currentPtrY * 0.09;

        camera.position.x = currentPtrX * 0.18;
        camera.position.y = 0.25 - currentPtrY * 0.12;
        camera.lookAt(0, 0, 0);

        // Periodic screen transition demonstrating live Website & Mobile creation
        const slideState = Math.floor(elapsed / 3.8) % 2 === 1;
        if (slideState !== lastSlideState) {
          lastSlideState = slideState;
          const prog = slideState ? 1 : 0;
          if (desktopCtx) {
            paintDesktopEditorScreen(desktopCtx, 1024, 640, prog);
            desktopTexture.needsUpdate = true;
          }
          if (phoneCtx) {
            paintMobileAppScreen(phoneCtx, 512, 1024, prog);
            phoneTexture.needsUpdate = true;
          }
        }
      }

      renderer.render(scene, camera);
    };

    const tick = () => {
      if (!isVisible || prefersReducedMotion) {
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
          if (isVisible) {
            renderFrame();
            if (!prefersReducedMotion && !rafId) {
              rafId = requestAnimationFrame(tick);
            }
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(container);

    renderFrame();
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      applyThemeRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);

      floorGeo.dispose();
      floorMat.dispose();
      desktopChassisGeo.dispose();
      desktopBezelGeo.dispose();
      desktopScreenGeo.dispose();
      desktopScreenMat.dispose();
      desktopTexture.dispose();
      phoneChassisGeo.dispose();
      phoneTrimGeo.dispose();
      phoneScreenGeo.dispose();
      phoneScreenMat.dispose();
      phoneTexture.dispose();
      chassisMat.dispose();
      bezelMat.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
