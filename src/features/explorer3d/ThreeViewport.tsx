import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ar } from '@/core/i18n/ar';
import type { DevicePart3D, ExplorerModel } from './models';

function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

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
  const rootRef = useRef<THREE.Group | null>(null);
  const nodesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const basesRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const highlightedMaterialsRef = useRef<Map<THREE.MeshStandardMaterial, { emissive: THREE.Color; intensity: number }>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    setLoading(true);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      onWebglError();
      return;
    }

    let active = true;
    let frameId = 0;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07111b');
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
    camera.position.set(0, 0.6, 4.4);
    scene.add(new THREE.HemisphereLight(0xe5f4ff, 0x142235, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.7);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x6bb8ff, 1.1);
    fillLight.position.set(-4, 2, -3);
    scene.add(fillLight);

    const root = new THREE.Group();
    scene.add(root);
    rootRef.current = root;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.className = 'block h-full w-full touch-none';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.6;
    controls.maxDistance = 8;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.8;

    const resize = () => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(container);
    window.addEventListener('resize', resize);

    const render = () => {
      if (!active) return;
      frameId = window.requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    frameId = window.requestAnimationFrame(render);

    const loader = new GLTFLoader();
    loader.load(
      model.assetUrl,
      (gltf) => {
        if (!active) {
          disposeObject(gltf.scene);
          return;
        }
        const device = gltf.scene;
        const initialBounds = new THREE.Box3().setFromObject(device);
        const size = initialBounds.getSize(new THREE.Vector3());
        const center = initialBounds.getCenter(new THREE.Vector3());
        const largestSide = Math.max(size.x, size.y, size.z, 0.01);
        const scale = 2.35 / largestSide;
        device.scale.setScalar(scale);
        device.position.copy(center).multiplyScalar(-scale);
        root.add(device);

        const scaledBounds = new THREE.Box3().setFromObject(device);
        const scaledSize = scaledBounds.getSize(new THREE.Vector3());
        const fitSize = Math.max(scaledSize.x, scaledSize.y, scaledSize.z, 0.5);
        const distance = fitSize / (2 * Math.tan((camera.fov * Math.PI) / 360)) * 1.16;
        camera.position.set(distance * 0.16, distance * 0.14, distance);
        camera.near = Math.max(0.01, distance / 100);
        camera.far = distance * 20;
        camera.updateProjectionMatrix();
        controls.target.set(0, 0, 0);
        controls.update();

        const nodes = new Map<string, THREE.Object3D>();
        const bases = new Map<string, THREE.Vector3>();
        for (const part of model.parts) {
          const node = device.getObjectByName(part.nodeName);
          if (!node) continue;
          nodes.set(part.id, node);
          bases.set(part.id, node.position.clone());
        }
        nodesRef.current = nodes;
        basesRef.current = bases;
        setLoading(false);
      },
      undefined,
      () => {
        if (active) onWebglError();
      },
    );

    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      controls.dispose();
      disposeObject(root);
      renderer.dispose();
      renderer.domElement.remove();
      rootRef.current = null;
      nodesRef.current.clear();
      basesRef.current.clear();
    };
  }, [model, onWebglError]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.rotation.y = (rotationDeg * Math.PI) / 180;
    for (const part of model.parts) {
      const node = nodesRef.current.get(part.id);
      const base = basesRef.current.get(part.id);
      if (!node || !base) continue;
      node.position.copy(base);
      if (exploded) {
        node.position.add(new THREE.Vector3(...part.explodedOffset));
      }
    }
  }, [exploded, model, rotationDeg]);

  useEffect(() => {
    if (loading) return;
    const selected = nodesRef.current.get(selectedPartId);
    const part = model.parts.find((item: DevicePart3D) => item.id === selectedPartId);
    if (!selected || !part) return;

    for (const [material, original] of highlightedMaterialsRef.current) {
      material.emissive.copy(original.emissive);
      material.emissiveIntensity = original.intensity;
    }
    highlightedMaterialsRef.current.clear();

    selected.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!(material instanceof THREE.MeshStandardMaterial)) continue;
        highlightedMaterialsRef.current.set(material, {
          emissive: material.emissive.clone(),
          intensity: material.emissiveIntensity,
        });
        material.emissive.set(part.color);
        material.emissiveIntensity = 0.38;
      }
    });
  }, [exploded, loading, model, selectedPartId]);

  return (
    <div
      ref={containerRef}
      className="relative h-[280px] w-full overflow-hidden rounded-2xl border border-line bg-[#07111b]"
      role="img"
      aria-label={`${model.nameAr} / ${model.nameEn}`}
      aria-describedby="three-interaction-hint"
    >
      {loading && (
        <div role="status" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-sm text-white/75">
          {ar.explorer3d.loadingLabel}
        </div>
      )}
      <span id="three-interaction-hint" className="sr-only">{ar.explorer3d.dragHint}</span>
    </div>
  );
}
