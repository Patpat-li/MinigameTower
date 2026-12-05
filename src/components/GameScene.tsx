import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import type { Tower, Enemy as EnemyData, Projectile as ProjectileData } from '../types';
import { GAME_CONFIG } from '../gameData';
import { BUILD_NODES, PATH_LENGTH } from '../game/path';
import TowerModel from './Tower';
import Enemy from './Enemy';
import Projectile from './Projectile';
import Environment from './Environment';

interface Props {
  towers: Tower[];
  enemies: EnemyData[];
  projectiles: ProjectileData[];
  selectedTower: number | null;
  onSelectTower: (id: number) => void;
  onPlaceTower: (x: number, z: number) => void;
}

function VisualFeedback({ enemies, projectiles, shake }: { enemies: EnemyData[]; projectiles: ProjectileData[]; shake: { current: number } }) {
  const burstSlots = useMemo(() => Array.from({ length: GAME_CONFIG.maxParticles }, () => ({
    active: false, age: 0, x: 0, z: 0, color: '#ffffff', death: false
  })), []);
  const numberSlots = useMemo(() => Array.from({ length: 16 }, () => ({
    active: false, age: 0, x: 0, z: 0, amount: 0
  })), []);
  const previousEnemies = useRef(new Map<number, EnemyData>());
  const currentEnemies = useRef(new Map<number, EnemyData>());
  const previousProjectiles = useRef(new Map<number, ProjectileData>());
  const currentProjectiles = useRef(new Map<number, ProjectileData>());
  const burstCursor = useRef(0);
  const numberCursor = useRef(0);
  const burstGroups = useRef<Array<Group | null>>([]);
  const burstRings = useRef<Array<Mesh | null>>([]);
  const burstSpheres = useRef<Array<Mesh | null>>([]);
  const burstCorpses = useRef<Array<Group | null>>([]);
  const burstSparks = useRef<Array<Array<Mesh | null>>>([]);
  const corpseParts = useRef<Array<Array<Mesh | null>>>([]);
  const numberGroups = useRef<Array<Group | null>>([]);
  const numberMeshes = useRef<Array<InstancedMesh | null>>([]);
  const numberMaterials = useMemo(() => Array.from({ length: 16 }, () => new MeshBasicMaterial({
    color: '#ffe7a0', transparent: true, opacity: 1, toneMapped: false
  })), []);
  const burstIndices = useMemo(() => Array.from({ length: GAME_CONFIG.maxParticles }, (_, index) => index), []);
  const damageIndices = useMemo(() => Array.from({ length: 16 }, (_, index) => index), []);
  const sparkIndices = useMemo(() => Array.from({ length: 7 }, (_, index) => index), []);
  const corpseSides = useMemo(() => [-1, 1], []);
  const digitGeometry = useMemo(() => new BoxGeometry(0.095, 0.018, 0.018), []);
  const digitSegments = useMemo(() => [
    [0, 1, 2, 3, 4, 5], [1, 2], [0, 1, 6, 4, 3], [0, 1, 6, 2, 3],
    [5, 6, 1, 2], [0, 5, 6, 2, 3], [0, 5, 6, 4, 2, 3], [0, 1, 2],
    [0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 5, 6]
  ], []);
  const digitPositions = useMemo(() => [
    [0, 0.12, false], [0.064, 0.06, true], [0.064, -0.06, true], [0, -0.12, false],
    [-0.064, -0.06, true], [-0.064, 0.06, true], [0, 0, false]
  ] as const, []);
  const dummy = useMemo(() => new Object3D(), []);

  const emitBurst = useCallback((x: number, z: number, color: string, death: boolean) => {
    let slotIndex = -1;
    for (let attempt = 0; attempt < burstSlots.length; attempt++) {
      const candidate = (burstCursor.current + attempt) % burstSlots.length;
      if (!burstSlots[candidate].active) {
        slotIndex = candidate;
        break;
      }
    }
    if (slotIndex < 0) slotIndex = burstCursor.current;
    burstCursor.current = (slotIndex + 1) % burstSlots.length;
    const slot = burstSlots[slotIndex];
    slot.active = true;
    slot.age = 0;
    slot.x = x;
    slot.z = z;
    slot.color = color;
    slot.death = death;
    const group = burstGroups.current[slotIndex];
    if (group) {
      group.visible = true;
      group.position.set(x, 0, z);
    }
    const ring = burstRings.current[slotIndex];
    if (ring) {
      ring.visible = true;
      (ring.material as MeshBasicMaterial).color.set(color);
    }
    const sphere = burstSpheres.current[slotIndex];
    if (sphere) {
      sphere.visible = true;
      (sphere.material as MeshBasicMaterial).color.set(color);
    }
    const corpse = burstCorpses.current[slotIndex];
    if (corpse) {
      corpse.visible = death;
      corpse.rotation.z = 0;
      corpse.position.y = 0.22;
      corpse.scale.setScalar(1);
    }
    for (const part of corpseParts.current[slotIndex] ?? []) {
      if (part) (part.material as MeshStandardMaterial).opacity = 1;
    }
    for (let particleIndex = 0; particleIndex < (burstSparks.current[slotIndex]?.length ?? 0); particleIndex++) {
      const spark = burstSparks.current[slotIndex][particleIndex];
      if (!spark) continue;
      spark.visible = true;
      (spark.material as MeshBasicMaterial).color.set(particleIndex % 2 ? '#ffd58b' : color);
      (spark.material as MeshBasicMaterial).opacity = 1;
    }
  }, [burstSlots]);

  const emitDamageNumber = useCallback((x: number, z: number, amount: number) => {
    const value = Math.max(1, Math.min(999, Math.round(amount)));
    const index = numberCursor.current;
    numberCursor.current = (index + 1) % numberSlots.length;
    const slot = numberSlots[index];
    slot.active = true;
    slot.age = 0;
    slot.x = x;
    slot.z = z;
    slot.amount = value;
    const group = numberGroups.current[index];
    const mesh = numberMeshes.current[index];
    const material = numberMaterials[index];
    if (!group || !mesh || !material) return;
    group.visible = true;
    group.position.set(x, 0.9, z);
    material.opacity = 1;
    const digits = String(value).padStart(3, ' ').slice(-3);
    for (let place = 0; place < 3; place++) {
      const digit = digits.charCodeAt(place) - 48;
      const litSegments = digit >= 0 && digit <= 9 ? digitSegments[digit] : [];
      for (let segment = 0; segment < 7; segment++) {
        const [segmentX, segmentY, vertical] = digitPositions[segment];
        const enabled = litSegments.includes(segment);
        dummy.position.set((place - 1) * 0.19 + segmentX, segmentY, 0);
        dummy.rotation.set(0, 0, vertical ? Math.PI / 2 : 0);
        dummy.scale.setScalar(enabled ? 1 : 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(place * 7 + segment, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [digitPositions, digitSegments, dummy, numberMaterials, numberSlots]);

  useEffect(() => {
    const oldEnemies = previousEnemies.current;
    const nextEnemies = currentEnemies.current;
    nextEnemies.clear();
    for (const enemy of enemies) nextEnemies.set(enemy.id, enemy);
    for (const enemy of enemies) {
      const previous = oldEnemies.get(enemy.id);
      if (previous && enemy.hp < previous.hp) {
        const damage = previous.hp - enemy.hp;
        emitBurst(enemy.x, enemy.z, '#b8e378', false);
        emitDamageNumber(enemy.x, enemy.z, damage);
      }
    }
    for (const [id, enemy] of oldEnemies) {
      if (!nextEnemies.has(id) && enemy.progress < PATH_LENGTH - 0.7) emitBurst(enemy.x, enemy.z, '#90a867', true);
    }
    previousEnemies.current = nextEnemies;
    currentEnemies.current = oldEnemies;

    const oldProjectiles = previousProjectiles.current;
    const nextProjectiles = currentProjectiles.current;
    nextProjectiles.clear();
    for (const projectile of projectiles) nextProjectiles.set(projectile.id, projectile);
    for (const [id, projectile] of oldProjectiles) {
      if (nextProjectiles.has(id)) continue;
      emitBurst(projectile.x, projectile.z, projectile.color, false);
      shake.current = Math.min(1, shake.current + (projectile.type === 'cannon' ? 0.7 : 0.18));
    }
    previousProjectiles.current = nextProjectiles;
    currentProjectiles.current = oldProjectiles;
  }, [enemies, projectiles, emitBurst, emitDamageNumber, shake]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    for (let index = 0; index < burstSlots.length; index++) {
      const slot = burstSlots[index];
      if (!slot.active) continue;
      slot.age += dt;
      const progress = Math.min(slot.age / 0.65, 1);
      const ring = burstRings.current[index];
      const sphere = burstSpheres.current[index];
      const corpse = burstCorpses.current[index];
      if (ring) {
        ring.scale.setScalar(0.45 + progress * 2.4);
        (ring.material as MeshBasicMaterial).opacity = (1 - progress) * 0.8;
      }
      if (sphere) {
        sphere.visible = !slot.death;
        sphere.scale.setScalar(0.25 + progress * 0.6);
        (sphere.material as MeshBasicMaterial).opacity = (1 - progress) * 0.5;
      }
      if (corpse && slot.death) {
        corpse.rotation.z = progress * 1.18;
        corpse.position.y = 0.22 + progress * 0.12;
        corpse.scale.y = 1 - progress * 0.55;
        const parts = corpseParts.current[index];
        if (parts) for (const part of parts) {
          if (part) (part.material as MeshStandardMaterial).opacity = 1 - progress;
        }
      }
      for (let particleIndex = 0; particleIndex < (burstSparks.current[index]?.length ?? 0); particleIndex++) {
        const spark = burstSparks.current[index][particleIndex];
        if (!spark) continue;
        const angle = particleIndex * Math.PI * 2 / burstSparks.current[index].length;
        spark.position.set(Math.cos(angle) * progress * 0.75, progress * (0.25 + (particleIndex % 3) * 0.16), Math.sin(angle) * progress * 0.75);
        spark.scale.setScalar((1 - progress) * 0.09);
        (spark.material as MeshBasicMaterial).opacity = 1 - progress;
      }
      if (slot.age >= 0.65) {
        slot.active = false;
        const group = burstGroups.current[index];
        if (group) group.visible = false;
      }
    }
    for (let index = 0; index < numberSlots.length; index++) {
      const slot = numberSlots[index];
      if (!slot.active) continue;
      slot.age += dt;
      const group = numberGroups.current[index];
      const material = numberMaterials[index];
      if (group) group.position.y = 0.9 + slot.age * 1.2;
      if (material) material.opacity = Math.max(0, 1 - slot.age / 0.85);
      if (slot.age >= 0.85) {
        slot.active = false;
        if (group) group.visible = false;
      }
    }
  });

  return <group>
    {burstIndices.map(index => <group key={`burst-${index}`} ref={node => { burstGroups.current[index] = node; }} visible={false}>
      <mesh ref={node => { burstRings.current[index] = node; }} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} visible={false}>
        <ringGeometry args={[0.26, 0.34, 20]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.8} depthWrite={false} />
      </mesh>
      <mesh ref={node => { burstSpheres.current[index] = node; }} position={[0, 0.72, 0]} visible={false}>
        <sphereGeometry args={[0.16, 10, 10]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.5} toneMapped={false} />
      </mesh>
      {sparkIndices.map(sparkIndex => <mesh key={sparkIndex} ref={node => {
        const slots = burstSparks.current;
        if (!slots[index]) slots[index] = [];
        slots[index][sparkIndex] = node;
      }} visible={false}>
        <sphereGeometry args={[1, 5, 5]} /><meshBasicMaterial color="#ffffff" transparent opacity={1} depthWrite={false} toneMapped={false} />
      </mesh>)}
      <group ref={node => { burstCorpses.current[index] = node; }} visible={false}>
        <mesh ref={node => {
          if (!corpseParts.current[index]) corpseParts.current[index] = [];
          corpseParts.current[index][0] = node;
        }} position={[0, 0.38, 0]} castShadow>
          <capsuleGeometry args={[0.17, 0.34, 3, 7]} /><meshStandardMaterial color="#657a52" transparent opacity={1} roughness={0.9} />
        </mesh>
        <mesh ref={node => { corpseParts.current[index][1] = node; }} position={[0, 0.76, 0.03]}>
          <sphereGeometry args={[0.16, 8, 7]} /><meshStandardMaterial color="#89966a" transparent opacity={1} roughness={0.9} />
        </mesh>
        {corpseSides.map((side, partIndex) => <mesh key={`arm-${side}`} ref={node => { corpseParts.current[index][partIndex + 2] = node; }} position={[side * 0.23, 0.44, 0]} rotation={[0, 0, side * 0.45]}>
          <capsuleGeometry args={[0.06, 0.28, 3, 6]} /><meshStandardMaterial color="#526643" transparent opacity={1} roughness={0.95} />
        </mesh>)}
        {corpseSides.map((side, partIndex) => <mesh key={`leg-${side}`} ref={node => { corpseParts.current[index][partIndex + 4] = node; }} position={[side * 0.1, 0.11, 0]}>
          <capsuleGeometry args={[0.07, 0.2, 3, 6]} /><meshStandardMaterial color="#403d34" transparent opacity={1} roughness={0.95} />
        </mesh>)}
      </group>
    </group>)}
    {damageIndices.map(index => <group key={`damage-${index}`} ref={node => { numberGroups.current[index] = node; }} visible={false} rotation={[0, -0.56, 0]}>
      <instancedMesh ref={node => { numberMeshes.current[index] = node; }} args={[digitGeometry, numberMaterials[index], 21]} />
    </group>)}
  </group>;
}

function CameraShake({ shake }: { shake: { current: number } }) {
  const { camera } = useThree();
  const offset = useRef(new Vector3());
  const time = useRef(0);
  const power = useRef(0);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    camera.position.sub(offset.current);
    offset.current.set(0, 0, 0);
    power.current = Math.max(power.current * Math.exp(-dt * 11), shake.current * 0.09);
    shake.current *= Math.exp(-dt * 8);
    time.current += dt * 48;
    if (power.current > 0.002) {
      offset.current.set(
        Math.sin(time.current) * power.current,
        Math.cos(time.current * 1.37) * power.current * 0.55,
        Math.sin(time.current * 0.73) * power.current * 0.6
      );
      camera.position.add(offset.current);
    }
  });
  return null;
}

function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (!(camera instanceof Object)) return;
    const compact = size.width < 700;
    const portrait = size.height > size.width;
    if ('position' in camera && 'fov' in camera) {
      if (compact) {
        camera.position.set(portrait ? -5.5 : -7.5, portrait ? 25 : 21, portrait ? 23 : 19);
        (camera as { fov: number }).fov = portrait ? 48 : 45;
      } else {
        camera.position.set(-6.5, 18, 16);
        (camera as { fov: number }).fov = 45;
      }
      camera.updateProjectionMatrix();
    }
  }, [camera, size.height, size.width]);
  return null;
}

function BuildPad({
  node, occupied, onPlaceTower
}: {
  node: typeof BUILD_NODES[number];
  occupied: boolean;
  onPlaceTower: (x: number, z: number) => void;
}) {
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (ring.current && !occupied) {
      ring.current.rotation.z += 0.006;
      ring.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2.4 + node.id) * 0.05);
    }
  });
  return <group position={[node.x, 0.04, node.z]} onClick={event => {
    event.stopPropagation();
    if (!occupied) onPlaceTower(node.x, node.z);
  }}>
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
      <ringGeometry args={[0.42, 0.52, 28]} />
      <meshBasicMaterial color={occupied ? '#6d7788' : '#6fe9ff'} transparent opacity={occupied ? 0.22 : 0.64} depthWrite={false} />
    </mesh>
    {!occupied && <mesh position={[0, 0.08, 0]}>
      <octahedronGeometry args={[0.12, 0]} />
      <meshBasicMaterial color="#a7f5ff" toneMapped={false} />
    </mesh>}
  </group>;
}

function Battlefield({ towers, enemies, projectiles, selectedTower, onSelectTower, onPlaceTower }: Props) {
  const shake = useRef(0);
  const occupiedNodes = useMemo(() => new Set(towers.map(tower => tower.nodeId)), [towers]);
  return <>
    <color attach="background" args={['#080b13']} />
    <fog attach="fog" args={['#080b13', 17, 34]} />
    <ambientLight intensity={0.58} color="#9ab6dc" />
    <hemisphereLight args={['#253e67', '#1b1716', 0.72]} />
    <directionalLight position={[-5, 12, 4]} intensity={2} color="#b4c9ff" castShadow shadow-mapSize={[1024, 1024]} />
    <pointLight position={[2, 5, -2]} color="#154b91" intensity={12} distance={28} />
    <Stars radius={55} depth={28} count={850} factor={2.5} fade speed={0.25} />
    <Environment />
    {BUILD_NODES.map(node => <BuildPad key={node.id} node={node} occupied={occupiedNodes.has(node.id)} onPlaceTower={onPlaceTower} />)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, 0]} onClick={event => { event.stopPropagation(); onPlaceTower(event.point.x, event.point.z); }}>
      <planeGeometry args={[22, 16]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
    {towers.map(tower => <TowerModel key={tower.id} tower={tower} enemies={enemies} selected={selectedTower === tower.id} onSelect={onSelectTower} />)}
    {enemies.map(enemy => <Enemy key={enemy.id} enemy={enemy} />)}
    {projectiles.map(projectile => <Projectile key={projectile.id} projectile={projectile} enemies={enemies} />)}
    <VisualFeedback enemies={enemies} projectiles={projectiles} shake={shake} />
    <CameraShake shake={shake} />
    <OrbitControls makeDefault target={[3.5, 0, 0]} enableRotate={false} enablePan enableZoom enableDamping dampingFactor={0.08} minDistance={12} maxDistance={30} minPolarAngle={0.72} maxPolarAngle={1.12} panSpeed={0.55} zoomSpeed={0.65} />
  </>;
}

export default function GameScene(props: Props) {
  return <Canvas shadows camera={{ position: [-6.5, 18, 16], fov: 45 }} dpr={[1, 1.5]}>
    <ResponsiveCamera />
    <Battlefield {...props} />
  </Canvas>;
}
