/**
 * VisualForge 3D & Motion Engine
 * Self-contained 3D perspective transforms, WebGL/Canvas mathematical 3D meshes,
 * interactive cursor tracking, scroll-triggered rotation, and standalone export runtime.
 */

export const VF_3D_CSS = `
/* ==========================================================================
   VisualForge 3D & Motion Stylesheet
   ========================================================================== */

:root {
  --vf-primary-3d: #6D28D9;
  --vf-accent-3d: #06B6D4;
  --vf-glow-3d: rgba(109, 40, 217, 0.45);
}

/* 3D Scene Viewports & Perspective Containers */
.vf-3d-scene {
  perspective: 1200px;
  perspective-origin: 50% 50%;
  transform-style: preserve-3d;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
}

.vf-3d-viewport {
  transform-style: preserve-3d;
  will-change: transform;
  transition: transform 0.15s cubic-bezier(0.2, 0, 0, 1);
}

/* Floating Animation */
@keyframes vf-float-bob {
  0%, 100% {
    transform: translateY(0px) rotateX(0deg) rotateZ(0deg);
  }
  50% {
    transform: translateY(-16px) rotateX(4deg) rotateZ(-2deg);
  }
}

/* Continuous 3D Y-Axis & X-Axis Spin */
@keyframes vf-spin-3d {
  0% {
    transform: rotateX(15deg) rotateY(0deg);
  }
  100% {
    transform: rotateX(15deg) rotateY(360deg);
  }
}

@keyframes vf-spin-slow {
  0% {
    transform: rotateY(0deg);
  }
  100% {
    transform: rotateY(360deg);
  }
}

/* Orbital Ring Spin */
@keyframes vf-orbit-spin {
  0% {
    transform: rotateX(75deg) rotateZ(0deg);
  }
  100% {
    transform: rotateX(75deg) rotateZ(360deg);
  }
}

/* Iridescent Color Shift */
@keyframes vf-iridescent-shift {
  0% {
    filter: hue-rotate(0deg);
  }
  50% {
    filter: hue-rotate(90deg);
  }
  100% {
    filter: hue-rotate(0deg);
  }
}

/* Cyber Neon Pulse */
@keyframes vf-pulse-neon {
  0%, 100% {
    box-shadow: 0 0 25px rgba(6, 182, 212, 0.4), inset 0 0 15px rgba(109, 40, 217, 0.3);
  }
  50% {
    box-shadow: 0 0 45px rgba(6, 182, 212, 0.7), inset 0 0 25px rgba(109, 40, 217, 0.5);
  }
}

/* Motion Modifier Classes */
.vf-motion-float {
  animation: vf-float-bob 5s ease-in-out infinite;
}

.vf-motion-spin {
  animation: vf-spin-3d 14s linear infinite;
}

.vf-motion-spin-slow {
  animation: vf-spin-slow 22s linear infinite;
}

.vf-motion-iridescent {
  animation: vf-iridescent-shift 8s ease-in-out infinite;
}

.vf-motion-pulse {
  animation: vf-pulse-neon 3s ease-in-out infinite;
}

/* --------------------------------------------------------------------------
   3D Holographic Cube
   -------------------------------------------------------------------------- */
.vf-cube-3d {
  width: 140px;
  height: 140px;
  position: relative;
  transform-style: preserve-3d;
  margin: 40px auto;
}

.vf-cube-face {
  position: absolute;
  width: 140px;
  height: 140px;
  background: rgba(109, 40, 217, 0.12);
  border: 1.5px solid rgba(139, 92, 246, 0.6);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #DDD6FE;
  box-shadow: inset 0 0 20px rgba(109, 40, 217, 0.25);
  box-sizing: border-box;
}

.vf-cube-front  { transform: rotateY(0deg) translateZ(70px); }
.vf-cube-back   { transform: rotateY(180deg) translateZ(70px); }
.vf-cube-right  { transform: rotateY(90deg) translateZ(70px); }
.vf-cube-left   { transform: rotateY(-90deg) translateZ(70px); }
.vf-cube-top    { transform: rotateX(90deg) translateZ(70px); }
.vf-cube-bottom { transform: rotateX(-90deg) translateZ(70px); }

/* --------------------------------------------------------------------------
   3D Floating Glass Sphere
   -------------------------------------------------------------------------- */
.vf-sphere-3d {
  width: 160px;
  height: 160px;
  position: relative;
  margin: 30px auto;
  transform-style: preserve-3d;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vf-sphere-orb {
  width: 140px;
  height: 140px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.95) 0%, rgba(192, 132, 252, 0.7) 35%, rgba(109, 40, 217, 0.85) 70%, rgba(30, 27, 75, 0.95) 100%);
  box-shadow: 0 16px 40px rgba(109, 40, 217, 0.4), inset -8px -8px 20px rgba(15, 23, 42, 0.7), inset 6px 6px 16px rgba(255, 255, 255, 0.6);
  position: relative;
}

.vf-sphere-orb::after {
  content: '';
  position: absolute;
  top: 15%;
  left: 20%;
  width: 35%;
  height: 25%;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0) 75%);
  transform: rotate(-25deg);
}

.vf-orbit-ring {
  position: absolute;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  border: 2px dashed rgba(6, 182, 212, 0.75);
  box-shadow: 0 0 15px rgba(6, 182, 212, 0.4);
  transform: rotateX(75deg);
  animation: vf-orbit-spin 10s linear infinite;
  pointer-events: none;
}

/* --------------------------------------------------------------------------
   3D Iridescent Gem / Crystal
   -------------------------------------------------------------------------- */
.vf-gem-3d {
  width: 150px;
  height: 170px;
  position: relative;
  margin: 30px auto;
  transform-style: preserve-3d;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vf-gem-shape {
  width: 130px;
  height: 150px;
  clip-path: polygon(50% 0%, 90% 20%, 100% 70%, 50% 100%, 0% 70%, 10% 20%);
  background: linear-gradient(135deg, rgba(244, 114, 182, 0.85) 0%, rgba(139, 92, 246, 0.8) 40%, rgba(6, 182, 212, 0.85) 100%);
  box-shadow: 0 15px 35px rgba(139, 92, 246, 0.45);
  position: relative;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  transition: transform 0.25s ease;
}

.vf-gem-facet-overlay {
  position: absolute;
  inset: 0;
  clip-path: polygon(50% 0%, 90% 20%, 50% 50%, 10% 20%);
  background: rgba(255, 255, 255, 0.35);
  pointer-events: none;
}

/* --------------------------------------------------------------------------
   3D Interactive Tilt Card
   -------------------------------------------------------------------------- */
.vf-3d-tilt-card {
  position: relative;
  border-radius: 18px;
  padding: 32px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(228, 228, 231, 0.8);
  box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.08), 0 4px 10px -2px rgba(0, 0, 0, 0.03);
  transform-style: preserve-3d;
  transition: transform 0.1s ease-out, box-shadow 0.2s ease;
  overflow: hidden;
  cursor: pointer;
}

.vf-3d-tilt-card:hover {
  box-shadow: 0 20px 40px -10px rgba(109, 40, 217, 0.2), 0 8px 16px -4px rgba(0, 0, 0, 0.06);
}

.vf-tilt-inner {
  transform: translateZ(30px);
  transform-style: preserve-3d;
}

.vf-tilt-glare {
  position: absolute;
  inset: 0;
  border-radius: 18px;
  background: radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.45), transparent 70%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease;
}

.vf-3d-tilt-card:hover .vf-tilt-glare {
  opacity: 1;
}

/* Dark Theme Variant of 3D Tilt Card */
.vf-3d-tilt-card.vf-dark-card {
  background: rgba(18, 18, 24, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 12px 35px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.15);
  color: #FFFFFF;
}

.vf-3d-tilt-card.vf-dark-card:hover {
  border-color: rgba(6, 182, 212, 0.5);
  box-shadow: 0 20px 50px rgba(6, 182, 212, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

/* --------------------------------------------------------------------------
   3D Canvas Meshes (Torus, Particle Constellations, Icosahedron)
   -------------------------------------------------------------------------- */
.vf-3d-canvas {
  display: block;
  width: 100%;
  max-width: 480px;
  height: 380px;
  margin: 0 auto;
  border-radius: 16px;
  background: transparent;
  touch-action: none;
}

/* Reduced Motion Fallback */
@media (prefers-reduced-motion: reduce) {
  .vf-motion-float,
  .vf-motion-spin,
  .vf-motion-spin-slow,
  .vf-motion-iridescent,
  .vf-motion-pulse,
  .vf-orbit-ring {
    animation: none !important;
  }
}
`;

export const VF_3D_RUNTIME_SCRIPT = `
(function() {
  'use strict';

  function initVisualForge3D() {
    // 1. Interactive Mouse Tracking Parallax on 3D Viewports
    var interactiveElements = document.querySelectorAll('[data-vf-motion="mouse-follow"], .vf-3d-interactive');
    
    interactiveElements.forEach(function(el) {
      if (el.__vf3dBound) return;
      el.__vf3dBound = true;

      var parent = el.closest('section') || el.closest('.vf-3d-scene') || document.body;
      var targetX = 0;
      var targetY = 0;
      var currentX = 0;
      var currentY = 0;
      var sensitivity = parseFloat(el.getAttribute('data-vf-sensitivity') || '25');
      var scale = parseFloat(el.getAttribute('data-vf-scale') || '1');
      var animId = null;

      function onMouseMove(e) {
        var rect = parent.getBoundingClientRect();
        var centerX = rect.left + rect.width / 2;
        var centerY = rect.top + rect.height / 2;
        var normX = (e.clientX - centerX) / (rect.width / 2 || 1);
        var normY = (e.clientY - centerY) / (rect.height / 2 || 1);

        targetX = normY * -sensitivity;
        targetY = normX * sensitivity;

        if (!animId) {
          animId = requestAnimationFrame(render);
        }
      }

      function render() {
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;

        el.style.transform = 'rotateX(' + currentX.toFixed(2) + 'deg) rotateY(' + currentY.toFixed(2) + 'deg) scale(' + scale + ')';

        if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
          animId = requestAnimationFrame(render);
        } else {
          animId = null;
        }
      }

      parent.addEventListener('mousemove', onMouseMove);
      parent.addEventListener('mouseleave', function() {
        targetX = 0;
        targetY = 0;
        if (!animId) animId = requestAnimationFrame(render);
      });
    });

    // 2. 3D Tilt Cards with Dynamic Specular Glare
    var tiltCards = document.querySelectorAll('.vf-3d-tilt-card');
    tiltCards.forEach(function(card) {
      if (card.__vfTiltBound) return;
      card.__vfTiltBound = true;

      var glare = card.querySelector('.vf-tilt-glare');

      card.addEventListener('mousemove', function(e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var centerX = rect.width / 2;
        var centerY = rect.height / 2;

        var rotateX = ((y - centerY) / centerY) * -12;
        var rotateY = ((x - centerX) / centerX) * 12;

        card.style.transform = 'perspective(1000px) rotateX(' + rotateX.toFixed(2) + 'deg) rotateY(' + rotateY.toFixed(2) + 'deg) scale3d(1.02, 1.02, 1.02)';

        if (glare) {
          var glareX = (x / rect.width) * 100;
          var glareY = (y / rect.height) * 100;
          glare.style.background = 'radial-gradient(circle at ' + glareX.toFixed(1) + '% ' + glareY.toFixed(1) + '%, rgba(255,255,255,0.45), transparent 60%)';
        }
      });

      card.addEventListener('mouseleave', function() {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      });
    });

    // 3. Scroll-Triggered Progressive 3D Rotation
    var scrollSpinElements = document.querySelectorAll('[data-vf-motion="scroll-trigger"], .vf-3d-scroll-spin');
    if (scrollSpinElements.length > 0) {
      var lastScrollY = window.scrollY || window.pageYOffset;
      var scrollAccumulator = 0;

      window.addEventListener('scroll', function() {
        var currentScrollY = window.scrollY || window.pageYOffset;
        var delta = currentScrollY - lastScrollY;
        lastScrollY = currentScrollY;
        scrollAccumulator += delta * 0.4;

        scrollSpinElements.forEach(function(el) {
          var baseRotX = parseFloat(el.getAttribute('data-vf-rot-x') || '15');
          var scale = parseFloat(el.getAttribute('data-vf-scale') || '1');
          el.style.transform = 'rotateX(' + baseRotX + 'deg) rotateY(' + scrollAccumulator.toFixed(1) + 'deg) scale(' + scale + ')';
        });
      }, { passive: true });
    }

    // 4. Mathematical 3D Mesh Engine on HTML5 Canvas (Torus Knot, Particles, Polyhedron)
    var canvasElements = document.querySelectorAll('canvas[data-vf-mesh]');
    canvasElements.forEach(function(canvas) {
      if (canvas.__vfMeshInitialized) return;
      canvas.__vfMeshInitialized = true;

      var ctx = canvas.getContext('2d');
      if (!ctx) return;

      var meshType = canvas.getAttribute('data-vf-mesh') || 'torus';
      var primaryColor = canvas.getAttribute('data-vf-color') || '#6D28D9';
      var accentColor = canvas.getAttribute('data-vf-accent') || '#06B6D4';

      // High-DPI Canvas scaling
      var dpr = window.devicePixelRatio || 1;
      var width = canvas.clientWidth || 400;
      var height = canvas.clientHeight || 350;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);

      var rotX = 0.3;
      var rotY = 0.5;
      var targetRotX = 0.3;
      var targetRotY = 0.5;

      canvas.addEventListener('mousemove', function(e) {
        var rect = canvas.getBoundingClientRect();
        var normX = (e.clientX - rect.left) / rect.width - 0.5;
        var normY = (e.clientY - rect.top) / rect.height - 0.5;
        targetRotX = normY * 1.5;
        targetRotY = normX * 2.0;
      });

      // Mesh 1: Cyber 3D Torus Knot
      if (meshType === 'torus' || meshType === 'knot') {
        var p = 2, q = 3;
        var steps = 140;
        var R = 75, r = 28;

        function drawTorus() {
          ctx.clearRect(0, 0, width, height);

          rotX += (targetRotX - rotX) * 0.05 + 0.005;
          rotY += (targetRotY - rotY) * 0.05 + 0.01;

          var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
          var cosY = Math.cos(rotY), sinY = Math.sin(rotY);

          var points = [];
          for (var i = 0; i <= steps; i++) {
            var phi = (i / steps) * Math.PI * 2 * p;
            var theta = (i / steps) * Math.PI * 2 * q;

            var x0 = (R + r * Math.cos(theta)) * Math.cos(phi);
            var y0 = (R + r * Math.cos(theta)) * Math.sin(phi);
            var z0 = -r * Math.sin(theta);

            // Rotate Y
            var x1 = x0 * cosY + z0 * sinY;
            var z1 = -x0 * sinY + z0 * cosY;

            // Rotate X
            var y2 = y0 * cosX - z1 * sinX;
            var z2 = y0 * sinX + z1 * cosX;

            var fov = 280;
            var scale = fov / (fov + z2 + 100);
            points.push({
              x: width / 2 + x1 * scale,
              y: height / 2 + y2 * scale,
              z: z2,
              scale: scale
            });
          }

          // Draw neon ribbon lines
          for (var j = 0; j < points.length - 1; j++) {
            var p1 = points[j];
            var p2 = points[j + 1];

            var grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
            var alpha = Math.max(0.2, (p1.z + 100) / 200);
            grad.addColorStop(0, primaryColor);
            grad.addColorStop(1, accentColor);

            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = grad;
            ctx.lineWidth = Math.max(1.5, p1.scale * 3.5);
            ctx.shadowColor = accentColor;
            ctx.shadowBlur = p1.scale * 12;
            ctx.stroke();
          }

          requestAnimationFrame(drawTorus);
        }
        drawTorus();
      }

      // Mesh 2: 3D Constellation Particle Field
      else if (meshType === 'particles' || meshType === 'galaxy') {
        var particleCount = 100;
        var particles = [];

        for (var i = 0; i < particleCount; i++) {
          var radius = 60 + Math.random() * 80;
          var theta = Math.random() * Math.PI * 2;
          var phi = Math.acos(Math.random() * 2 - 1);

          particles.push({
            x: radius * Math.sin(phi) * Math.cos(theta),
            y: radius * Math.sin(phi) * Math.sin(theta),
            z: radius * Math.cos(phi),
            size: 1.5 + Math.random() * 2
          });
        }

        function drawParticles() {
          ctx.clearRect(0, 0, width, height);

          rotX += (targetRotX - rotX) * 0.05 + 0.003;
          rotY += (targetRotY - rotY) * 0.05 + 0.008;

          var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
          var cosY = Math.cos(rotY), sinY = Math.sin(rotY);

          var projected = [];

          for (var k = 0; k < particles.length; k++) {
            var p = particles[k];

            var x1 = p.x * cosY + p.z * sinY;
            var z1 = -p.x * sinY + p.z * cosY;

            var y2 = p.y * cosX - z1 * sinX;
            var z2 = p.y * sinX + z1 * cosX;

            var fov = 260;
            var scale = fov / (fov + z2 + 80);
            projected.push({
              x: width / 2 + x1 * scale,
              y: height / 2 + y2 * scale,
              z: z2,
              scale: scale,
              size: p.size * scale
            });
          }

          // Connect nearby particles with subtle glowing lines
          for (var a = 0; a < projected.length; a++) {
            for (var b = a + 1; b < projected.length; b++) {
              var dx = projected[a].x - projected[b].x;
              var dy = projected[a].y - projected[b].y;
              var dist = Math.sqrt(dx * dx + dy * dy);

              if (dist < 42) {
                var alpha = (1 - dist / 42) * 0.35;
                ctx.beginPath();
                ctx.moveTo(projected[a].x, projected[a].y);
                ctx.lineTo(projected[b].x, projected[b].y);
                ctx.strokeStyle = 'rgba(6, 182, 212, ' + alpha + ')';
                ctx.lineWidth = 1;
                ctx.shadowBlur = 0;
                ctx.stroke();
              }
            }
          }

          // Render particle nodes
          for (var m = 0; m < projected.length; m++) {
            var pt = projected[m];
            var alpha = Math.max(0.3, (pt.z + 80) / 160);

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fillStyle = m % 2 === 0 ? primaryColor : accentColor;
            ctx.globalAlpha = alpha;
            ctx.shadowColor = accentColor;
            ctx.shadowBlur = 8;
            ctx.fill();
            ctx.globalAlpha = 1;
          }

          requestAnimationFrame(drawParticles);
        }
        drawParticles();
      }

      // Mesh 3: 3D Faceted Icosahedron Gem
      else {
        var t = (1 + Math.sqrt(5)) / 2;
        var r = 65;
        var rawVerts = [
          [-1,  t,  0], [ 1,  t,  0], [-1, -t,  0], [ 1, -t,  0],
          [ 0, -1,  t], [ 0,  1,  t], [ 0, -1, -t], [ 0,  1, -t],
          [ t,  0, -1], [ t,  0,  1], [-t,  0, -1], [-t,  0,  1]
        ];

        var faces = [
          [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
          [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
          [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
          [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
        ];

        function drawGem() {
          ctx.clearRect(0, 0, width, height);

          rotX += (targetRotX - rotX) * 0.05 + 0.008;
          rotY += (targetRotY - rotY) * 0.05 + 0.012;

          var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
          var cosY = Math.cos(rotY), sinY = Math.sin(rotY);

          var transformed = [];
          for (var v = 0; v < rawVerts.length; v++) {
            var vert = rawVerts[v];
            var x0 = vert[0] * r;
            var y0 = vert[1] * r;
            var z0 = vert[2] * r;

            var x1 = x0 * cosY + z0 * sinY;
            var z1 = -x0 * sinY + z0 * cosY;

            var y2 = y0 * cosX - z1 * sinX;
            var z2 = y0 * sinX + z1 * cosX;

            var fov = 300;
            var scale = fov / (fov + z2 + 100);
            transformed.push({
              x: width / 2 + x1 * scale,
              y: height / 2 + y2 * scale,
              z: z2
            });
          }

          // Calculate face centers for depth sorting (Painter's algorithm)
          var sortedFaces = [];
          for (var f = 0; f < faces.length; f++) {
            var fIdx = faces[f];
            var pA = transformed[fIdx[0]];
            var pB = transformed[fIdx[1]];
            var pC = transformed[fIdx[2]];

            // Normal vector for lighting & backface culling
            var vAx = pB.x - pA.x, vAy = pB.y - pA.y;
            var vBx = pC.x - pA.x, vBy = pC.y - pA.y;
            var normalZ = vAx * vBy - vAy * vBx;

            var avgZ = (pA.z + pB.z + pC.z) / 3;
            sortedFaces.push({
              pA: pA, pB: pB, pC: pC,
              avgZ: avgZ,
              normalZ: normalZ
            });
          }

          sortedFaces.sort(function(a, b) { return a.avgZ - b.avgZ; });

          for (var i = 0; i < sortedFaces.length; i++) {
            var item = sortedFaces[i];
            if (item.normalZ > 0) { // Render only front-facing facets
              var intensity = Math.min(1, Math.max(0.15, item.normalZ / 1200));

              ctx.beginPath();
              ctx.moveTo(item.pA.x, item.pA.y);
              ctx.lineTo(item.pB.x, item.pB.y);
              ctx.lineTo(item.pC.x, item.pC.y);
              ctx.closePath();

              var grad = ctx.createLinearGradient(item.pA.x, item.pA.y, item.pC.x, item.pC.y);
              grad.addColorStop(0, 'rgba(109, 40, 217, ' + (intensity * 0.8) + ')');
              grad.addColorStop(1, 'rgba(6, 182, 212, ' + (intensity * 0.9) + ')');

              ctx.fillStyle = grad;
              ctx.fill();

              ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          requestAnimationFrame(drawGem);
        }
        drawGem();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVisualForge3D);
  } else {
    initVisualForge3D();
  }

  // Re-run on dynamic insertions
  window.__vfInit3D = initVisualForge3D;
})();
`;

/**
 * Clean block definitions for the 3D & Motion Left Sidebar Tab
 */
export const THREE_D_BLOCKS = [
  {
    id: 'vf-3d-cube-block',
    title: 'Holographic 3D Cube',
    category: '3D Objects',
    badge: 'CSS 3D',
    description: 'Rotating translucent glass cube with glowing borders and mouse-tracking parallax.',
    html: `
<div class="vf-3d-scene" data-vf-3d="cube" data-vf-motion="mouse-follow" data-vf-sensitivity="25" data-vf-scale="1" style="padding: 40px 0; text-align: center;">
  <div class="vf-3d-viewport vf-motion-float">
    <div class="vf-cube-3d vf-motion-spin">
      <div class="vf-cube-face vf-cube-front">CREATE</div>
      <div class="vf-cube-face vf-cube-back">FUTURE</div>
      <div class="vf-cube-face vf-cube-right">DESIGN</div>
      <div class="vf-cube-face vf-cube-left">IMPACT</div>
      <div class="vf-cube-face vf-cube-top">3D</div>
      <div class="vf-cube-face vf-cube-bottom">FORGE</div>
    </div>
  </div>
</div>`
  },
  {
    id: 'vf-3d-sphere-block',
    title: 'Floating Glass Sphere',
    category: '3D Objects',
    badge: '3D Orb',
    description: 'Glossy spherical orb with dynamic specular highlights and an orbital cyber ring.',
    html: `
<div class="vf-3d-scene" data-vf-3d="sphere" data-vf-motion="mouse-follow" data-vf-sensitivity="20" data-vf-scale="1" style="padding: 40px 0; text-align: center;">
  <div class="vf-3d-viewport vf-motion-float">
    <div class="vf-sphere-3d">
      <div class="vf-sphere-orb"></div>
      <div class="vf-orbit-ring"></div>
    </div>
  </div>
</div>`
  },
  {
    id: 'vf-3d-gem-block',
    title: 'Iridescent Crystal Gem',
    category: '3D Objects',
    badge: 'Prism',
    description: 'Polyhedral crystal with rainbow chromatic dispersion and dynamic hover refraction.',
    html: `
<div class="vf-3d-scene" data-vf-3d="gem" data-vf-motion="mouse-follow" data-vf-sensitivity="30" data-vf-scale="1" style="padding: 40px 0; text-align: center;">
  <div class="vf-3d-viewport vf-motion-float">
    <div class="vf-gem-3d vf-motion-iridescent">
      <div class="vf-gem-shape">
        <div class="vf-gem-facet-overlay"></div>
      </div>
    </div>
  </div>
</div>`
  },
  {
    id: 'vf-3d-canvas-torus',
    title: 'Cyber 3D Torus Knot',
    category: '3D Objects',
    badge: 'WebGL Canvas',
    description: 'Authentic 3D mathematical torus knot with neon ribbon shaders and mouse tracking.',
    html: `
<div class="vf-3d-scene" data-vf-3d="torus" style="padding: 24px 0; text-align: center;">
  <canvas class="vf-3d-canvas" data-vf-mesh="torus" data-vf-color="#6D28D9" data-vf-accent="#06B6D4" width="420" height="360"></canvas>
</div>`
  },
  {
    id: 'vf-3d-canvas-particles',
    title: '3D Constellation Cloud',
    category: '3D Objects',
    badge: 'WebGL Canvas',
    description: 'Interactive spherical constellation of 100+ interconnected 3D depth particles.',
    html: `
<div class="vf-3d-scene" data-vf-3d="particles" style="padding: 24px 0; text-align: center;">
  <canvas class="vf-3d-canvas" data-vf-mesh="particles" data-vf-color="#8B5CF6" data-vf-accent="#38BDF8" width="420" height="360"></canvas>
</div>`
  },
  {
    id: 'vf-3d-tilt-card-block',
    title: '3D Interactive Tilt Card',
    category: 'Interactive',
    badge: '3D Tilt',
    description: 'Perspective card that dynamically tilts towards user cursor with specular light glare.',
    html: `
<div style="max-width: 440px; margin: 30px auto; perspective: 1000px;">
  <div class="vf-3d-tilt-card" data-vf-3d="card">
    <div class="vf-tilt-glare"></div>
    <div class="vf-tilt-inner">
      <span style="display: inline-block; padding: 4px 12px; background: #FAF5FF; color: #6D28D9; border-radius: 999px; font-size: 11px; font-weight: 700; margin-bottom: 12px; border: 1px solid #EDE9FE;">INTERACTIVE 3D</span>
      <h3 style="font-size: 22px; font-weight: 800; color: #18181B; margin: 0 0 10px; letter-spacing: -0.5px;">Spatial Experience</h3>
      <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0 0 20px;">Move your mouse over this card to witness real-time 3D depth and dynamic specular glare tracking.</p>
      <a href="#learn-more" style="display: inline-block; padding: 10px 20px; background: #6D28D9; color: #FFFFFF; border-radius: 8px; font-size: 13px; font-weight: 600; text-decoration: none;">Explore Feature</a>
    </div>
  </div>
</div>`
  },
  {
    id: 'vf-3d-preset-agency-hero',
    title: 'Holographic Agency Hero',
    category: 'Scene Presets',
    badge: 'Dotlinecode Style',
    description: 'White editorial aesthetic with bold typography, iridescent crystal, and floating 3D cubes.',
    html: `
<section style="background: #FFFFFF; color: #18181B; padding: 90px 24px 80px; position: relative; overflow: hidden; border-bottom: 1px solid #F4F4F5;">
  <div style="max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 48px; align-items: center;">
    <div>
      <span style="display: inline-block; padding: 6px 14px; background: #F5F3FF; color: #7C3AED; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; margin-bottom: 20px; text-transform: uppercase;">Next-Gen Digital Production</span>
      <h1 style="font-size: 56px; font-weight: 900; line-height: 1.08; letter-spacing: -2px; margin: 0 0 24px; color: #09090B;">We design dimensions that defy the flat web.</h1>
      <p style="font-size: 19px; color: #52525B; line-height: 1.6; margin: 0 0 36px; max-width: 500px;">Crafting immersive, spatial web experiences for world-class brands with real-time 3D physics and cursor interaction.</p>
      <div style="display: flex; gap: 14px;">
        <a href="#work" style="background: #09090B; color: #FFFFFF; padding: 14px 32px; border-radius: 999px; font-weight: 700; font-size: 14px; text-decoration: none;">Explore Showreel</a>
        <a href="#contact" style="background: #FFFFFF; color: #09090B; border: 1px solid #E4E4E7; padding: 14px 28px; border-radius: 999px; font-weight: 600; font-size: 14px; text-decoration: none;">Book Studio Call</a>
      </div>
    </div>
    <div class="vf-3d-scene" data-vf-3d="gem" data-vf-motion="mouse-follow" data-vf-sensitivity="30" style="min-height: 400px;">
      <div class="vf-3d-viewport vf-motion-float">
        <div class="vf-gem-3d vf-motion-iridescent" style="transform: scale(1.35);">
          <div class="vf-gem-shape">
            <div class="vf-gem-facet-overlay"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`
  },
  {
    id: 'vf-3d-preset-web3-hero',
    title: 'Futuristic AI / Web3 Hero',
    category: 'Scene Presets',
    badge: 'ChainGPT Style',
    description: 'Dark cinematic platform with glowing cyan/purple cyber knot centerpiece and neon grid.',
    html: `
<section style="background: #09090D; color: #FFFFFF; padding: 100px 24px 90px; position: relative; overflow: hidden; border-bottom: 1px solid #1F1F2E;">
  <div style="position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 800px; height: 350px; background: radial-gradient(ellipse at center, rgba(109, 40, 217, 0.25) 0%, rgba(6, 182, 212, 0.1) 40%, transparent 70%); pointer-events: none;"></div>
  <div style="max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 40px; align-items: center; position: relative; z-index: 2;">
    <div>
      <span style="display: inline-block; padding: 6px 16px; background: rgba(6, 182, 212, 0.1); color: #22D3EE; border: 1px solid rgba(6, 182, 212, 0.3); border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 20px;">Autonomous AI Protocol v3.8</span>
      <h1 style="font-size: 58px; font-weight: 900; line-height: 1.08; letter-spacing: -2px; margin: 0 0 20px; color: #FFFFFF;">Intelligent Infrastructure for Decentralized Computing</h1>
      <p style="font-size: 18px; color: #94A3B8; line-height: 1.6; margin: 0 0 36px; max-width: 520px;">Unleash high-throughput model inferencing, trustless agent orchestration, and on-chain verification powered by holographic neural nodes.</p>
      <div style="display: flex; gap: 14px;">
        <a href="#dapp" style="background: linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%); color: #FFFFFF; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 14px; text-decoration: none; box-shadow: 0 0 25px rgba(6, 182, 212, 0.4);">Launch DApp</a>
        <a href="#docs" style="background: rgba(255, 255, 255, 0.05); color: #F1F5F9; border: 1px solid rgba(255, 255, 255, 0.15); padding: 14px 28px; border-radius: 10px; font-weight: 600; font-size: 14px; text-decoration: none;">Read Whitepaper</a>
      </div>
    </div>
    <div class="vf-3d-scene" data-vf-3d="torus">
      <canvas class="vf-3d-canvas" data-vf-mesh="torus" data-vf-color="#7C3AED" data-vf-accent="#06B6D4" width="460" height="400"></canvas>
    </div>
  </div>
</section>`
  }
];

/**
 * Returns complete combined 3D styles and base reset
 */
export function get3DStyles(): string {
  return VF_3D_CSS;
}

/**
 * Returns complete standalone 3D runtime JavaScript
 */
export function get3DRuntimeScript(): string {
  return VF_3D_RUNTIME_SCRIPT;
}

/**
 * Injects 3D styles and runtime scripts into a standalone HTML string
 */
export function inject3DAssetsIntoHtml(html: string): string {
  if (!html) return '';
  let processed = html;

  if (!processed.includes('vf-3d-scene') && !processed.includes('vf-3d-canvas') && !processed.includes('vf-3d-tilt-card')) {
    return processed;
  }

  // Inject CSS if missing
  if (!processed.includes('vf-float-bob')) {
    const styleTag = `<style id="vf-3d-styles">\n${VF_3D_CSS}\n</style>`;
    if (processed.includes('</head>')) {
      processed = processed.replace('</head>', `${styleTag}\n</head>`);
    } else {
      processed = `${styleTag}\n${processed}`;
    }
  }

  // Inject JS runtime if missing
  if (!processed.includes('initVisualForge3D')) {
    const scriptTag = `<script id="vf-3d-runtime">\n${VF_3D_RUNTIME_SCRIPT}\n</script>`;
    if (processed.includes('</body>')) {
      processed = processed.replace('</body>', `${scriptTag}\n</body>`);
    } else {
      processed = `${processed}\n${scriptTag}`;
    }
  }

  return processed;
}
