import { useEffect, useRef } from 'react';
import { Group, MathUtils, Mesh, MeshStandardMaterial } from 'three';
import { useFrame } from '@react-three/fiber';
import type { Enemy as EnemyData } from '../types';
import { ENEMY_DATA } from '../gameData';

export default function Enemy({ enemy }: { enemy: EnemyData }) {
  const data = ENEMY_DATA[enemy.type];
  const scale = data.scale;
  const ratio = Math.max(0, enemy.hp / enemy.maxHp);
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const torso = useRef<Mesh>(null);
  const head = useRef<Mesh>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const hitTimer = useRef(1);
  const previousHp = useRef(enemy.hp);
  const motion = useRef({
    fromX: enemy.previousX, fromZ: enemy.previousZ, fromHeading: enemy.previousHeading,
    toX: enemy.x, toZ: enemy.z, toHeading: enemy.heading, elapsed: 1
  });

  useEffect(() => {
    motion.current = {
      fromX: enemy.previousX, fromZ: enemy.previousZ, fromHeading: enemy.previousHeading,
      toX: enemy.x, toZ: enemy.z, toHeading: enemy.heading, elapsed: 0
    };
  }, [enemy.previousX, enemy.previousZ, enemy.previousHeading, enemy.x, enemy.z, enemy.heading]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    motion.current.elapsed = Math.min(motion.current.elapsed + dt, 1 / 30);
    const alpha = Math.min(motion.current.elapsed / (1 / 30), 1);
    const headingDelta = Math.atan2(
      Math.sin(motion.current.toHeading - motion.current.fromHeading),
      Math.cos(motion.current.toHeading - motion.current.fromHeading)
    );
    if (root.current) {
      root.current.position.set(
        MathUtils.lerp(motion.current.fromX, motion.current.toX, alpha),
        0,
        MathUtils.lerp(motion.current.fromZ, motion.current.toZ, alpha)
      );
      root.current.rotation.y = motion.current.fromHeading + headingDelta * alpha;
    }
    if (enemy.hp < previousHp.current) hitTimer.current = 0;
    previousHp.current = enemy.hp;
    hitTimer.current = Math.min(hitTimer.current + dt, 1);
    const gait = clock.elapsedTime * (enemy.type === 'runner' ? 10 : 6) + enemy.id * 1.7;
    const step = Math.sin(gait);
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(gait * 2)) * scale * 0.08;
      body.current.rotation.z = Math.sin(gait * 0.5) * 0.08 + (hitTimer.current < 0.25 ? Math.sin(hitTimer.current * 25) * (1 - hitTimer.current / 0.25) * 0.3 : 0);
      body.current.rotation.x = hitTimer.current < 0.2 ? Math.sin(hitTimer.current * 32) * (1 - hitTimer.current / 0.2) * 0.28 : 0;
    }
    if (leftArm.current) leftArm.current.rotation.x = 0.18 + step * 0.38;
    if (rightArm.current) rightArm.current.rotation.x = 0.18 - step * 0.38;
    if (leftLeg.current) leftLeg.current.rotation.x = -step * 0.48;
    if (rightLeg.current) rightLeg.current.rotation.x = step * 0.48;

    const flash = Math.max(0, 1 - hitTimer.current / 0.18);
    const torsoMaterial = torso.current?.material as MeshStandardMaterial | undefined;
    const headMaterial = head.current?.material as MeshStandardMaterial | undefined;
    if (torsoMaterial) torsoMaterial.emissiveIntensity = 0.15 + flash * 1.8;
    if (headMaterial) headMaterial.emissiveIntensity = 0.15 + flash * 1.8;
  });

  return <group ref={root} position={[enemy.x, 0, enemy.z]} rotation={[0, enemy.heading, 0]}>
    <group ref={body}>
      <group position={[0, scale * 0.95, 0]}>
        <mesh ref={torso} position={[0, 0, 0]} castShadow>
          <capsuleGeometry args={[scale * 0.32, scale * 0.62, 4, 8]} />
          <meshStandardMaterial color="#465d43" roughness={0.92} emissive="#243b25" emissiveIntensity={0.15} />
        </mesh>
        <mesh position={[0, -scale * 0.2, scale * 0.05]} castShadow>
          <boxGeometry args={[scale * 0.72, scale * 0.12, scale * 0.5]} />
          <meshStandardMaterial color="#49372e" roughness={0.95} />
        </mesh>
        <mesh ref={head} position={[0, scale * 0.58, scale * 0.04]} castShadow>
          <sphereGeometry args={[scale * 0.3, 10, 8]} />
          <meshStandardMaterial color="#708158" roughness={0.88} emissive="#344220" emissiveIntensity={0.15} />
        </mesh>
        <mesh position={[0, scale * 0.42, -scale * 0.27]} castShadow>
          <boxGeometry args={[scale * 0.26, scale * 0.1, scale * 0.12]} />
          <meshStandardMaterial color="#263029" roughness={1} />
        </mesh>
        {[-1, 1].map(side => <mesh key={side} position={[side * scale * 0.12, scale * 0.62, -scale * 0.29]}>
          <sphereGeometry args={[scale * 0.055, 8, 8]} />
          <meshBasicMaterial color="#ff503f" toneMapped={false} />
        </mesh>)}
      </group>

      <group ref={leftArm} position={[-scale * 0.34, scale * 1.48, 0]}>
        <mesh position={[0, -scale * 0.26, scale * 0.11]} rotation={[0.4, 0, -0.15]} castShadow>
          <capsuleGeometry args={[scale * 0.11, scale * 0.42, 3, 6]} />
          <meshStandardMaterial color="#5c6e4b" roughness={0.95} />
        </mesh>
        <mesh position={[0, -scale * 0.52, scale * 0.24]}><sphereGeometry args={[scale * 0.12, 8, 7]} /><meshStandardMaterial color="#87956a" roughness={0.9} /></mesh>
      </group>
      <group ref={rightArm} position={[scale * 0.34, scale * 1.48, 0]}>
        <mesh position={[0, -scale * 0.26, scale * 0.11]} rotation={[0.4, 0, 0.15]} castShadow>
          <capsuleGeometry args={[scale * 0.11, scale * 0.42, 3, 6]} />
          <meshStandardMaterial color="#465a3f" roughness={0.95} />
        </mesh>
        <mesh position={[0, -scale * 0.52, scale * 0.24]}><sphereGeometry args={[scale * 0.12, 8, 7]} /><meshStandardMaterial color="#87956a" roughness={0.9} /></mesh>
      </group>

      <group ref={leftLeg} position={[-scale * 0.16, scale * 0.54, 0]}>
        <mesh position={[0, -scale * 0.31, 0]} castShadow><capsuleGeometry args={[scale * 0.13, scale * 0.38, 3, 6]} /><meshStandardMaterial color="#394335" roughness={0.95} /></mesh>
      </group>
      <group ref={rightLeg} position={[scale * 0.16, scale * 0.54, 0]}>
        <mesh position={[0, -scale * 0.31, 0]} castShadow><capsuleGeometry args={[scale * 0.13, scale * 0.38, 3, 6]} /><meshStandardMaterial color="#394335" roughness={0.95} /></mesh>
      </group>
      {enemy.type === 'tank' || enemy.type === 'boss' ? <mesh position={[0, scale * 1.17, -scale * 0.17]} castShadow><boxGeometry args={[scale * 0.68, scale * 0.48, scale * 0.18]} /><meshStandardMaterial color="#423941" metalness={0.45} roughness={0.6} /></mesh> : null}
      {enemy.type === 'boss' && <mesh position={[0, scale * 1.66, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[scale * 0.12, scale * 0.48, scale * 0.12]} /><meshStandardMaterial color="#b74341" emissive="#541923" /></mesh>}
    </group>

    <group position={[0, scale * 2.15 + 0.18, 0]}>
      <mesh position={[0, 0, 0]}><planeGeometry args={[0.72, 0.075]} /><meshBasicMaterial color="#24151b" side={2} /></mesh>
      <mesh position={[-(0.72 * (1 - ratio)) / 2, 0, 0.01]}><planeGeometry args={[0.72 * ratio, 0.055]} /><meshBasicMaterial color="#a6d86b" side={2} /></mesh>
    </group>
  </group>;
}
