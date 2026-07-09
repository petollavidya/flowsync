import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Accent palette
const ACCENT = [0x6366f1, 0x818cf8, 0x4338ca, 0xa78bfa, 0x6366f1];

function randomBetween(a, b) {
  return a + Math.random() * (b - a);
}

export default function Hero3D() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // ── Renderer ──────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // ── Scene & camera ────────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 7);

    // ── Lights ────────────────────────────────────────────────────────────────
    const ambient = new THREE.AmbientLight(0x6366f1, 0.4);
    scene.add(ambient);

    const point1 = new THREE.PointLight(0x818cf8, 2.5, 20);
    point1.position.set(4, 3, 3);
    scene.add(point1);

    const point2 = new THREE.PointLight(0x4338ca, 1.8, 15);
    point2.position.set(-4, -2, 2);
    scene.add(point2);

    // ── Floating shapes ───────────────────────────────────────────────────────
    const shapes = [];
    const shapeGroup = new THREE.Group();
    scene.add(shapeGroup);

    const geometries = [
      new THREE.IcosahedronGeometry(0.38, 0),
      new THREE.IcosahedronGeometry(0.25, 1),
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.TorusGeometry(0.22, 0.08, 10, 20),
      // Cylinder instead of Capsule (unavailable in r128)
      new THREE.CylinderGeometry(0.08, 0.08, 0.4, 10),
      new THREE.OctahedronGeometry(0.3),
    ];

    const positions = [];
    const COUNT = 12;

    for (let i = 0; i < COUNT; i++) {
      const geoIndex = i % geometries.length;
      const color = ACCENT[i % ACCENT.length];

      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.35,
        metalness: 0.2,
        roughness: 0.55,
        transparent: true,
        opacity: 0.72,
        wireframe: i % 4 === 0,
      });

      const mesh = new THREE.Mesh(geometries[geoIndex], mat);

      const pos = new THREE.Vector3(
        randomBetween(-4.5, 4.5),
        randomBetween(-2.8, 2.8),
        randomBetween(-2.5, 0.5)
      );
      mesh.position.copy(pos);
      mesh.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );

      mesh.userData = {
        rotSpeed: new THREE.Vector3(
          randomBetween(-0.004, 0.004),
          randomBetween(-0.006, 0.006),
          randomBetween(-0.003, 0.003)
        ),
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: randomBetween(0.3, 0.7),
        floatAmp: randomBetween(0.06, 0.15),
        baseY: pos.y,
      };

      positions.push(pos.clone());
      shapeGroup.add(mesh);
      shapes.push(mesh);
    }

    // ── Connection lines (BufferGeometry) ────────────────────────────────────
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.18,
    });

    const lineGroup = new THREE.Group();
    scene.add(lineGroup);

    // Connect nearby pairs
    const MAX_DIST = 3.5;
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        if (positions[i].distanceTo(positions[j]) < MAX_DIST) {
          const points = [positions[i].clone(), positions[j].clone()];
          const geo = new THREE.BufferGeometry().setFromPoints(points);
          const line = new THREE.Line(geo, lineMat);
          lineGroup.add(line);
        }
      }
    }

    // ── Particle field (subtle background stars) ──────────────────────────────
    const particleCount = 180;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3]     = randomBetween(-8, 8);
      pPositions[i * 3 + 1] = randomBetween(-6, 6);
      pPositions[i * 3 + 2] = randomBetween(-6, -1);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x818cf8,
      size: 0.04,
      transparent: true,
      opacity: 0.5,
    });
    scene.add(new THREE.Points(particleGeo, particleMat));

    // ── Animation loop ────────────────────────────────────────────────────────
    let animId;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Slow scene rotation
      shapeGroup.rotation.y = t * 0.055;
      shapeGroup.rotation.x = Math.sin(t * 0.025) * 0.12;
      lineGroup.rotation.y = t * 0.055;
      lineGroup.rotation.x = Math.sin(t * 0.025) * 0.12;

      // Individual shape animation
      shapes.forEach((mesh) => {
        const { rotSpeed, floatOffset, floatSpeed, floatAmp, baseY } = mesh.userData;
        mesh.rotation.x += rotSpeed.x;
        mesh.rotation.y += rotSpeed.y;
        mesh.rotation.z += rotSpeed.z;
        mesh.position.y = baseY + Math.sin(t * floatSpeed + floatOffset) * floatAmp;
      });

      renderer.render(scene, camera);
    };

    animate();

    // ── Resize handler ────────────────────────────────────────────────────────
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // ── Cleanup ───────────────────────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      geometries.forEach((g) => g.dispose());
      lineMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
      }}
    />
  );
}
