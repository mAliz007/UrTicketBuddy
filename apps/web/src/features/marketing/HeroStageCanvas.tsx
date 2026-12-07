import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export interface HeroStageCanvasProps {
  onFallback: () => void;
}

export function HeroStageCanvas({ onFallback }: HeroStageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let animationFrameId = 0;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    try {
      const width = container.clientWidth || 640;
      const height = container.clientHeight || 260;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 6.5, 11);
      camera.lookAt(0, 0.4, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      const ambientLight = new THREE.AmbientLight(0xf3efe6, 0.75);
      const pointLight = new THREE.PointLight(0xff6a33, 2.4, 30);
      pointLight.position.set(0, 6, 4);
      scene.add(ambientLight, pointLight);

      // Warm ink stage platform with subtle vermilion rim glow
      const stageGeo = new THREE.CylinderGeometry(2.4, 2.7, 0.4, 32);
      const stageMat = new THREE.MeshStandardMaterial({
        color: 0x24211b,
        emissive: 0x360d02,
        roughness: 0.45,
      });
      geometries.push(stageGeo);
      materials.push(stageMat);
      const stageMesh = new THREE.Mesh(stageGeo, stageMat);
      stageMesh.position.set(0, -0.4, -1.5);
      scene.add(stageMesh);

      // Curved arc of seats in print-tuned Box Office status colours
      const seatGeo = new THREE.BoxGeometry(0.42, 0.35, 0.42);
      geometries.push(seatGeo);
      const seatColors = [0x1f9d55, 0x1f9d55, 0xf2b705, 0xd7263d];
      const seatMats = seatColors.map((hex) => {
        const mat = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.45,
        });
        materials.push(mat);
        return mat;
      });

      const seatGroup = new THREE.Group();
      for (let row = 0; row < 3; row += 1) {
        const radius = 4.2 + row * 1.1;
        const count = 11 + row * 3;
        for (let i = 0; i < count; i += 1) {
          const angle = -Math.PI * 0.42 + (i / (count - 1)) * Math.PI * 0.84;
          const mat = seatMats[(row * 5 + i) % seatMats.length];
          const seat = new THREE.Mesh(seatGeo, mat);
          seat.position.set(
            Math.sin(angle) * radius,
            row * 0.45,
            Math.cos(angle) * radius - 1.5,
          );
          seat.lookAt(0, row * 0.45, -1.5);
          seatGroup.add(seat);
        }
      }
      scene.add(seatGroup);

      // Floating paper tickets stamped in vermilion
      const ticketGeo = new THREE.BoxGeometry(1.1, 0.62, 0.06);
      const ticketMat = new THREE.MeshStandardMaterial({
        color: 0xf3efe6,
        emissive: 0xc93508,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      });
      geometries.push(ticketGeo);
      materials.push(ticketMat);

      const tickets: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i += 1) {
        const ticket = new THREE.Mesh(ticketGeo, ticketMat);
        ticket.position.set((i - 1) * 2.4, 2.0 + (i % 2) * 0.45, -0.8);
        scene.add(ticket);
        tickets.push(ticket);
      }

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 260;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", handleResize);

      let elapsed = 0;
      const animate = () => {
        elapsed += 0.016;
        seatGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.12;
        tickets.forEach((ticket, idx) => {
          ticket.position.y = 1.9 + Math.sin(elapsed * 1.4 + idx * 1.3) * 0.22;
          ticket.rotation.y = elapsed * 0.55 + idx;
        });
        renderer?.render(scene, camera);
        animationFrameId = window.requestAnimationFrame(animate);
      };
      animate();

      return () => {
        window.removeEventListener("resize", handleResize);
        window.cancelAnimationFrame(animationFrameId);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        }
      };
    } catch {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer?.dispose();
      onFallback();
      return undefined;
    }
  }, [onFallback]);

  return (
    <div
      ref={containerRef}
      data-testid="hero-three-canvas"
      aria-label="Interactive 3D arena seat preview"
      className="dot-grid-ink h-56 w-full overflow-hidden rounded-sm bg-ink sm:h-60"
    />
  );
}

export default HeroStageCanvas;
