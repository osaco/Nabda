import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ar } from '@/core/i18n/ar';
import type { DevicePart3D, ExplorerModel, InternalPart3D } from './models';

function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.LineSegments)) return;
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

function createInternalPart(part: InternalPart3D): THREE.Group {
  const group = new THREE.Group();
  group.name = part.id;
  const [width, height, depth] = part.size;
  const baseMaterial = new THREE.MeshStandardMaterial({
    color: part.color,
    roughness: 0.42,
    metalness: part.shape === 'connector' || part.shape === 'transformer' ? 0.48 : 0.12,
    emissive: part.color,
    emissiveIntensity: 0.035,
  });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: '#172432', roughness: 0.5, metalness: 0.2 });
  const detailMaterial = new THREE.MeshStandardMaterial({ color: '#D8F2F4', roughness: 0.35, metalness: 0.5 });
  const addBox = (size: [number, number, number], x: number, y: number, z: number, material = baseMaterial) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  };

  if (part.shape === 'capacitor') {
    const radius = Math.min(width, depth) * 0.38;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 20), baseMaterial);
    body.position.z = 0;
    group.add(body);
    for (const x of [-radius * 0.4, radius * 0.4]) {
      const terminal = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.1, radius * 0.1, height * 0.18, 8), detailMaterial);
      terminal.position.set(x, height * 0.56, 0);
      group.add(terminal);
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, Math.max(0.012, radius * 0.07), 6, 20), detailMaterial);
    band.position.y = -height * 0.24;
    group.add(band);
  } else if (part.shape === 'fan') {
    const radius = Math.min(width, height) * 0.46;
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth * 0.32, 24), darkMaterial);
    frame.rotation.x = Math.PI / 2;
    group.add(frame);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, depth * 0.38, 16), baseMaterial);
    hub.rotation.x = Math.PI / 2;
    group.add(hub);
    for (let index = 0; index < 5; index += 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.86, radius * 0.19, depth * 0.13), baseMaterial);
      blade.position.set(Math.cos((index * Math.PI * 2) / 5) * radius * 0.48, Math.sin((index * Math.PI * 2) / 5) * radius * 0.48, depth * 0.18);
      blade.rotation.z = (index * Math.PI * 2) / 5 + 0.3;
      group.add(blade);
    }
  } else if (part.shape === 'connector') {
    addBox([width, height, depth * 0.55], 0, 0, 0, darkMaterial);
    const count = 6;
    for (let index = 0; index < count; index += 1) {
      const socket = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.17, height * 0.17, depth * 0.18, 12), detailMaterial);
      socket.rotation.x = Math.PI / 2;
      socket.position.set(-width * 0.38 + (index * width * 0.76) / (count - 1), 0, depth * 0.38);
      group.add(socket);
    }
  } else if (part.shape === 'transformer') {
    addBox([width, height, depth], 0, 0, 0, darkMaterial);
    for (const x of [-width * 0.24, width * 0.24]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(Math.min(height, depth) * 0.29, Math.min(height, depth) * 0.11, 7, 18), baseMaterial);
      coil.position.x = x;
      group.add(coil);
    }
  } else if (part.shape === 'printer') {
    addBox([width, height, depth], 0, 0, 0, darkMaterial);
    for (const x of [-width * 0.28, width * 0.28]) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.18, height * 0.18, width * 0.18, 14), detailMaterial);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(x, height * 0.18, depth * 0.12);
      group.add(roller);
    }
    addBox([width * 0.76, height * 0.08, depth * 0.16], 0, -height * 0.2, depth * 0.46, baseMaterial);
  } else {
    const bodyMaterial = part.shape === 'board' ? new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.66, metalness: 0.1 }) : darkMaterial;
    addBox([width, height, depth], 0, 0, 0, bodyMaterial);
    if (part.shape === 'board') {
      const chipCount = 4;
      for (let index = 0; index < chipCount; index += 1) {
        const chip = new THREE.Mesh(new THREE.BoxGeometry(width * 0.16, height * 0.48, depth * 0.23), darkMaterial);
        chip.position.set(-width * 0.3 + index * width * 0.2, height * 0.62, index % 2 ? -depth * 0.18 : depth * 0.16);
        group.add(chip);
      }
      for (let index = 0; index < 7; index += 1) {
        addBox([width * 0.055, height * 0.1, depth * 0.78], -width * 0.42 + index * width * 0.14, -height * 0.57, 0, detailMaterial);
      }
    } else if (part.shape === 'battery') {
      addBox([width * 0.72, height * 0.1, depth * 0.82], 0, height * 0.52, 0, part.color === '#A78BFA' ? detailMaterial : baseMaterial);
      addBox([width * 0.07, height * 0.82, depth * 0.9], -width * 0.34, 0, 0, baseMaterial);
    } else {
      for (let index = 0; index < 5; index += 1) {
        addBox([width * 0.72, height * 0.07, depth * 0.04], 0, -height * 0.27 + index * height * 0.135, depth * 0.52, detailMaterial);
      }
    }
  }
  return group;
}

function createInternalAssembly(model: ExplorerModel): { group: THREE.Group; nodes: Map<string, THREE.Object3D> } {
  const group = new THREE.Group();
  group.name = `${model.id}-internal-assembly`;
  const nodes = new Map<string, THREE.Object3D>();
  const bounds = new THREE.Box3();
  for (const part of model.internals) {
    const node = createInternalPart(part);
    node.position.set(...part.position);
    nodes.set(part.id, node);
    group.add(node);
    const half = new THREE.Vector3(...part.size).multiplyScalar(0.5);
    const center = new THREE.Vector3(...part.position);
    bounds.expandByPoint(center.clone().sub(half));
    bounds.expandByPoint(center.clone().add(half));
  }
  if (!bounds.isEmpty()) {
    const size = bounds.getSize(new THREE.Vector3()).addScalar(0.12);
    const center = bounds.getCenter(new THREE.Vector3());
    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z)),
      new THREE.LineBasicMaterial({ color: '#58D7D0', transparent: true, opacity: 0.42, depthTest: false }),
    );
    frame.position.copy(center);
    group.add(frame);
    group.position.sub(center);
  }
  return { group, nodes };
}

export function ThreeViewport({
  model,
  selectedPartId,
  rotationDeg,
  exploded,
  insideView,
  onWebglError,
}: {
  model: ExplorerModel;
  selectedPartId: string;
  rotationDeg: number;
  exploded: boolean;
  insideView: boolean;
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
    const highlightedMaterials = highlightedMaterialsRef.current;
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

        const internalAssembly = createInternalAssembly(model);
        root.add(internalAssembly.group);
        device.visible = !insideView;
        internalAssembly.group.visible = insideView;
        const activeGroup = insideView ? internalAssembly.group : device;

        const scaledBounds = new THREE.Box3().setFromObject(activeGroup);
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
        const activeParts = insideView ? model.internals : model.parts;
        for (const part of activeParts) {
          const node = insideView
            ? internalAssembly.nodes.get(part.id)
            : device.getObjectByName((part as DevicePart3D).nodeName);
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
      for (const [material, original] of highlightedMaterials) {
        material.emissive.copy(original.emissive);
        material.emissiveIntensity = original.intensity;
      }
      highlightedMaterials.clear();
      disposeObject(root);
      renderer.dispose();
      renderer.domElement.remove();
      rootRef.current = null;
      nodesRef.current.clear();
      basesRef.current.clear();
    };
  }, [insideView, model, onWebglError]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.rotation.y = (rotationDeg * Math.PI) / 180;
    const activeParts = insideView ? model.internals : model.parts;
    for (const part of activeParts) {
      const node = nodesRef.current.get(part.id);
      const base = basesRef.current.get(part.id);
      if (!node || !base) continue;
      node.position.copy(base);
      if (exploded) {
        node.position.add(new THREE.Vector3(...part.explodedOffset));
      }
    }
  }, [exploded, insideView, model, rotationDeg]);

  useEffect(() => {
    if (loading) return;
    const selected = nodesRef.current.get(selectedPartId);
    const activeParts = insideView ? model.internals : model.parts;
    const part = activeParts.find((item) => item.id === selectedPartId);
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
  }, [exploded, insideView, loading, model, selectedPartId]);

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
