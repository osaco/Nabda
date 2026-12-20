import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ExplorerModel } from './models';

export function ThreeViewport({
  model,
  selectedPartId,
  rotationDeg,
  exploded,
  onWebglError,
}: {
  model: ExplorerModel;
  selectedPartId: string;
  rotationDeg: number;
  exploded: boolean;
  onWebglError: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const meshesRef = useRef<Record<string, THREE.Mesh>>({});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onWebglError();
      return;
    }

    const width = container.clientWidth || 320;
    const height = 280;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.6, 4.4);
    camera.lookAt(0, 0, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(4, 5, 6);
    scene.add(ambient, keyLight);

    const group = new THREE.Group();
    const map: Record<string, THREE.Mesh> = {};
    for (const part of model.parts) {
      const geo = new THREE.BoxGeometry(part.size[0], part.size[1], part.size[2]);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(part.color),
        roughness: 0.4,
        metalness: 0.15,
        transparent: true,
        opacity: part.id === selectedPartId ? 0.98 : 0.72,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const off: [number, number, number] = exploded ? part.explodedOffset : [0, 0, 0];
      mesh.position.set(part.pos[0] + off[0], part.pos[1] + off[1], part.pos[2] + off[2]);
      group.add(mesh);
      map[part.id] = mesh;
    }
    group.rotation.y = (rotationDeg * Math.PI) / 180;
    scene.add(group);

    groupRef.current = group;
    meshesRef.current = map;
    renderer.render(scene, camera);

    return () => {
      for (const mesh of Object.values(map)) {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }
      renderer.dispose();
    };
  }, [model, onWebglError, rotationDeg, exploded, selectedPartId]);

  return (
    <div
      ref={containerRef}
      className="h-[280px] w-full overflow-hidden rounded-2xl border border-line bg-[#060D14]"
      aria-label={`عرض ثلاثي الأبعاد: ${model.nameAr}`}
    />
  );
}
