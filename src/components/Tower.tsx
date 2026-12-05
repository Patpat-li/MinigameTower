import { useRef, useState } from 'react';
import { Mesh, Group, MeshBasicMaterial, PointLight } from 'three';
import { useFrame } from '@react-three/fiber';
import type { Tower as TowerData, Enemy as EnemyData } from '../types';
import { TOWER_DATA } from '../gameData';

interface Props {
  tower: TowerData;
  enemies: EnemyData[];
  selected: boolean;
  onSelect: (id: number) => void;
}

export default function Tower({ tower, enemies, selected, onSelect }: Props) {
  const [hovered, setHovered] = useState(false);
  const data = TOWER_DATA[tower.type];
  const root = useRef<Group>(null);
  const turret = useRef<Group>(null);
  const crystal = useRef<Group>(null);
  const orbit = useRef<Group>(null);
  const cannonBarrel = useRef<Group>(null);
  const wingLeft = useRef<Group>(null);
  const wingRight = useRef<Group>(null);
  const flash = useRef<Mesh>(null);
  const smoke = useRef<Mesh>(null);
  const bowString = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const sparks = useRef<(Mesh | null)[]>([]);
  const age = useRef(0);
  const burstAge = useRef(0);
  const attackAge = useRef(2);
  const previousCooldown = useRef(tower.cooldown);
  const previousLevel = useRef(tower.level);

  useFrame(({ clock }, delta) => {
    age.current += delta;
    const dt = Math.min(delta, 0.05);
    burstAge.current += dt;
    if (tower.cooldown > previousCooldown.current + 0.1) attackAge.current = 0;
    previousCooldown.current = tower.cooldown;

    if (tower.level !== previousLevel.current) {
      age.current = 0;
      burstAge.current = 0;
      previousLevel.current = tower.level;
    }

    const range = data.range + (tower.level - 1) * 0.55 + 0.6;
    let target: EnemyData | null = null;
    let bestScore = tower.targetPriority === 'closest' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    for (const enemy of enemies) {
      const dx = enemy.x - tower.x;
      const dz = enemy.z - tower.z;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared > range * range) continue;
      const score = tower.targetPriority === 'first'
        ? enemy.progress
        : tower.targetPriority === 'strongest'
          ? enemy.hp
          : distanceSquared;
      if (tower.targetPriority === 'closest' ? score < bestScore : score > bestScore) {
        bestScore = score;
        target = enemy;
      }
    }
    if (target && turret.current) {
      const desired = Math.atan2(target.x - tower.x, target.z - tower.z);
      const difference = Math.atan2(Math.sin(desired - turret.current.rotation.y), Math.cos(desired - turret.current.rotation.y));
      turret.current.rotation.y += difference * (1 - Math.exp(-dt * 7));
    }

    attackAge.current += dt;
    const recoil = Math.max(0, 1 - attackAge.current / 0.24);
    if (cannonBarrel.current) cannonBarrel.current.position.z = 0.48 - recoil * 0.38;
    if (tower.type === 'ballista' && turret.current) turret.current.position.z = -recoil * 0.16;
    if (bowString.current) bowString.current.position.z = 0.13 - recoil * 0.34;
    if (smoke.current) {
      const smokeAge = attackAge.current - 0.24;
      const smokeProgress = Math.min(Math.max(smokeAge / 0.55, 0), 1);
      smoke.current.visible = tower.type === 'cannon' && smokeAge >= 0 && smokeAge < 0.55;
      smoke.current.scale.setScalar(0.7 + smokeProgress * 2.2);
      (smoke.current.material as MeshBasicMaterial).opacity = (1 - smokeProgress) * 0.32;
    }
    if (tower.type === 'frost' && turret.current) turret.current.position.y = 1.26 + Math.sin(clock.elapsedTime * 2.7 + tower.id) * 0.07;
    if (flash.current) {
      flash.current.visible = recoil > 0;
      flash.current.scale.setScalar(0.55 + recoil * 1.5);
    }
    if (light.current) light.current.intensity = 1.4 + (recoil > 0 ? recoil * 7 : 0) + Math.sin(clock.elapsedTime * 3 + tower.id) * 0.25;
    if (crystal.current) {
      crystal.current.position.y = 1.63 + Math.sin(clock.elapsedTime * 2.4 + tower.id) * 0.09;
      crystal.current.rotation.y += dt * 0.8;
      crystal.current.rotation.z = Math.sin(clock.elapsedTime * 1.2 + tower.id) * 0.08;
    }
    if (orbit.current) orbit.current.rotation.y += dt * 1.4;
    if (wingLeft.current) wingLeft.current.rotation.z = 0.18 + Math.sin(clock.elapsedTime * 2.4 + tower.id) * 0.12 + recoil * 0.25;
    if (wingRight.current) wingRight.current.rotation.z = -0.18 - Math.sin(clock.elapsedTime * 2.4 + tower.id) * 0.12 - recoil * 0.25;

    const pop = Math.min(age.current / 0.38, 1);
    const bounce = pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.2 : 1 + Math.sin(clock.elapsedTime * 2.2 + tower.id) * 0.018;
    root.current?.scale.setScalar(bounce);
    for (let index = 0; index < sparks.current.length; index++) {
      const spark = sparks.current[index];
      if (!spark) continue;
      const progress = Math.min(Math.max((burstAge.current - index * 0.045) / 0.72, 0), 1);
      const angle = index * Math.PI * 2 / sparks.current.length;
      spark.position.set(Math.cos(angle) * (0.25 + progress * 0.62), 0.4 + progress * 1.2, Math.sin(angle) * (0.25 + progress * 0.62));
      spark.scale.setScalar((1 - progress) * 0.075);
      const material = spark.material as MeshBasicMaterial;
      material.opacity = burstAge.current < 0.8 ? 1 - progress : 0;
    }
  });

  return <group ref={root} position={[tower.x, 0, tower.z]} onClick={event => { event.stopPropagation(); onSelect(tower.id); }} onPointerOver={() => setHovered(true)} onPointerOut={() => setHovered(false)}>
    <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.72, 0.82, 0.35, 10]} />
      <meshStandardMaterial color={selected ? '#e5c779' : '#30394a'} metalness={0.55} roughness={0.42} />
    </mesh>
    <mesh position={[0, 0.43, 0]} castShadow>
      <cylinderGeometry args={[0.48, 0.61, 0.16, 10]} />
      <meshStandardMaterial color="#596274" metalness={0.65} roughness={0.34} />
    </mesh>
    {Array.from({ length: 8 }, (_, index) => {
      const angle = index * Math.PI / 4;
      return <mesh key={index} position={[Math.cos(angle) * 0.66, 0.22, Math.sin(angle) * 0.66]} castShadow>
        <boxGeometry args={[0.12, 0.16, 0.12]} />
        <meshStandardMaterial color="#8f7752" metalness={0.45} roughness={0.5} />
      </mesh>;
    })}

    {tower.type === 'arc' && <>
      <mesh position={[0, 0.95, 0]} castShadow><cylinderGeometry args={[0.25, 0.42, 0.9, 8]} /><meshStandardMaterial color="#183c50" metalness={0.65} roughness={0.3} emissive="#073548" /></mesh>
      <mesh position={[0, 1.02, 0]}><torusGeometry args={[0.34, 0.045, 8, 24]} /><meshStandardMaterial color="#49dfff" emissive="#00bbff" emissiveIntensity={2} metalness={0.65} /></mesh>
      <group ref={crystal}>
        <mesh castShadow><octahedronGeometry args={[0.34, 0]} /><meshStandardMaterial color="#70efff" emissive="#00aaff" emissiveIntensity={3.4} metalness={0.22} roughness={0.16} /></mesh>
        <pointLight ref={light} color={data.color} intensity={2} distance={5} />
      </group>
      <mesh ref={flash} position={[0, 1.65, 0]}><sphereGeometry args={[0.28, 12, 12]} /><meshBasicMaterial color="#e5ffff" transparent opacity={0.85} /></mesh>
    </>}

    {tower.type === 'cannon' && <>
      <mesh position={[0, 0.92, 0]} castShadow><cylinderGeometry args={[0.4, 0.5, 0.62, 10]} /><meshStandardMaterial color="#59452d" metalness={0.72} roughness={0.29} /></mesh>
      <group ref={turret} position={[0, 1.28, 0]}>
        <mesh castShadow><sphereGeometry args={[0.42, 12, 10]} /><meshStandardMaterial color="#b98439" metalness={0.82} roughness={0.23} /></mesh>
        <group ref={cannonBarrel} position={[0, 0, 0.48]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.43]} castShadow><cylinderGeometry args={[0.17, 0.25, 0.96, 12]} /><meshStandardMaterial color="#b3874c" metalness={0.8} roughness={0.25} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.92]}><torusGeometry args={[0.19, 0.045, 8, 16]} /><meshStandardMaterial color="#e3b75b" metalness={0.82} roughness={0.2} /></mesh>
          <mesh ref={flash} position={[0, 0, 1.02]}><sphereGeometry args={[0.22, 12, 12]} /><meshBasicMaterial color="#fff0b0" transparent opacity={0.85} /></mesh>
          <mesh ref={smoke} position={[0, 0.02, 1.08]} visible={false}><sphereGeometry args={[0.2, 8, 8]} /><meshBasicMaterial color="#555a62" transparent opacity={0.3} depthWrite={false} /></mesh>
        </group>
      </group>
      <pointLight ref={light} position={[0, 1.3, 0]} color="#ff9a37" intensity={1.4} distance={4} />
    </>}

    {tower.type === 'frost' && <>
      <mesh position={[0, 0.98, 0]} castShadow><cylinderGeometry args={[0.28, 0.47, 1, 7]} /><meshStandardMaterial color="#332d52" metalness={0.66} roughness={0.28} emissive="#29134e" /></mesh>
      <group ref={turret} position={[0, 1.26, 0]}>
        <mesh position={[0, 0.36, 0]} castShadow><octahedronGeometry args={[0.29, 0]} /><meshStandardMaterial color="#ce8fff" emissive="#782eff" emissiveIntensity={2.8} metalness={0.3} roughness={0.2} /></mesh>
        <group ref={orbit} position={[0, 0.36, 0]}>
          {[0, 1, 2].map(index => <mesh key={index} position={[Math.cos(index * Math.PI * 2 / 3) * 0.33, 0, Math.sin(index * Math.PI * 2 / 3) * 0.33]}>
            <sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color="#e9c2ff" />
          </mesh>)}
        </group>
      </group>
      <pointLight ref={light} position={[0, 1.5, 0]} color={data.color} intensity={1.4} distance={4.5} />
    </>}

    {tower.type === 'wing' && <>
      <mesh position={[0, 0.94, 0]} castShadow><cylinderGeometry args={[0.28, 0.48, 0.96, 8]} /><meshStandardMaterial color="#70552d" metalness={0.72} roughness={0.27} /></mesh>
      <group ref={turret} position={[0, 1.28, 0]}>
        <mesh position={[0, 0.18, 0]} castShadow><sphereGeometry args={[0.31, 12, 10]} /><meshStandardMaterial color="#f0c568" emissive="#9e621c" emissiveIntensity={0.9} metalness={0.72} roughness={0.25} /></mesh>
        <mesh ref={wingLeft} position={[-0.22, 0.16, 0]} rotation={[0, 0, 0.2]} castShadow><boxGeometry args={[0.66, 0.2, 0.1]} /><meshStandardMaterial color="#f5d992" emissive="#d79c32" emissiveIntensity={0.8} metalness={0.48} roughness={0.3} /></mesh>
        <mesh ref={wingRight} position={[0.22, 0.16, 0]} rotation={[0, 0, -0.2]} castShadow><boxGeometry args={[0.66, 0.2, 0.1]} /><meshStandardMaterial color="#f5d992" emissive="#d79c32" emissiveIntensity={0.8} metalness={0.48} roughness={0.3} /></mesh>
        <mesh ref={flash} position={[0, 0.18, 0.5]}><sphereGeometry args={[0.22, 12, 12]} /><meshBasicMaterial color="#fff0ad" transparent opacity={0.85} /></mesh>
      </group>
      <pointLight ref={light} position={[0, 1.8, 0]} color={data.color} intensity={1.6} distance={4.5} />
    </>}

    {tower.type === 'ballista' && <>
      <mesh position={[0, 0.88, 0]} castShadow><boxGeometry args={[0.52, 0.7, 0.56]} /><meshStandardMaterial color="#663b2d" roughness={0.62} /></mesh>
      <group ref={turret} position={[0, 1.22, 0]}>
        <mesh position={[0, 0, 0.12]} castShadow><boxGeometry args={[0.22, 0.18, 0.95]} /><meshStandardMaterial color="#9b5b36" metalness={0.25} roughness={0.5} /></mesh>
        <mesh position={[-0.48, 0, 0.08]} rotation={[0, 0, -0.38]} castShadow><boxGeometry args={[0.12, 0.16, 0.72]} /><meshStandardMaterial color="#663a2e" roughness={0.5} /></mesh>
        <mesh position={[0.48, 0, 0.08]} rotation={[0, 0, 0.38]} castShadow><boxGeometry args={[0.12, 0.16, 0.72]} /><meshStandardMaterial color="#663a2e" roughness={0.5} /></mesh>
        <mesh ref={bowString} position={[0, 0.03, 0.13]}><boxGeometry args={[0.94, 0.035, 0.045]} /><meshBasicMaterial color="#f2bc62" /></mesh>
        <mesh ref={flash} position={[0, 0.02, 0.7]}><sphereGeometry args={[0.12, 8, 8]} /><meshBasicMaterial color="#ffab49" transparent opacity={0.85} /></mesh>
      </group>
      <pointLight ref={light} position={[0, 1.35, 0]} color={data.color} intensity={1.1} distance={3.5} />
    </>}

    {tower.level > 1 && <mesh position={[0, 1.95 + tower.level * 0.08, 0]}><torusGeometry args={[0.34 + tower.level * 0.06, 0.035, 8, 24]} /><meshStandardMaterial color={data.color} emissive={data.color} emissiveIntensity={2.2} /></mesh>}
    {selected && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}><ringGeometry args={[data.range - 0.05, data.range, 64]} /><meshBasicMaterial color={data.color} transparent opacity={0.42} /></mesh>}
    {(hovered || selected) && <pointLight position={[0, 1.5, 0]} color={data.color} intensity={2} distance={4} />}
    {Array.from({ length: 8 }, (_, index) => <mesh key={`spark-${index}`} ref={node => { sparks.current[index] = node; }} position={[0, -10, 0]}>
      <sphereGeometry args={[1, 6, 6]} /><meshBasicMaterial color={data.color} transparent opacity={0} depthWrite={false} />
    </mesh>)}
  </group>;
}
