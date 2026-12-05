import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { useFrame } from '@react-three/fiber';
import type { Enemy as EnemyData, Projectile as ProjectileData } from '../types';

export default function Projectile({ projectile, enemies }: { projectile: ProjectileData; enemies: EnemyData[] }) {
  const orb = useRef<Mesh>(null);
  const trail = useRef<Mesh>(null);
  const beam = useRef<Mesh>(null);
  const chain = useRef<Mesh>(null);
  const vectors = useMemo(() => ({
    start: new Vector3(), end: new Vector3(), direction: new Vector3(), up: new Vector3(0, 1, 0)
  }), []);
  const motion = useRef({
    fromX: projectile.previousX, fromZ: projectile.previousZ, toX: projectile.x, toZ: projectile.z, elapsed: 1
  });

  useEffect(() => {
    motion.current = {
      fromX: projectile.previousX, fromZ: projectile.previousZ,
      toX: projectile.x, toZ: projectile.z, elapsed: 0
    };
  }, [projectile.previousX, projectile.previousZ, projectile.x, projectile.z]);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    motion.current.elapsed = Math.min(motion.current.elapsed + Math.min(delta, 0.05), 1 / 30);
    const alpha = Math.min(motion.current.elapsed / (1 / 30), 1);
    const x = MathUtils.lerp(motion.current.fromX, motion.current.toX, alpha);
    const z = MathUtils.lerp(motion.current.fromZ, motion.current.toZ, alpha);
    let target: EnemyData | null = null;
    for (const enemy of enemies) {
      if (enemy.id === projectile.targetId) {
        target = enemy;
        break;
      }
    }
    if (orb.current) {
      const arcHeight = projectile.type === 'cannon' ? 1.65 : projectile.type === 'ballista' ? 0.62 : 0;
      orb.current.position.set(
        x,
        1.08 + Math.sin(projectile.progress * Math.PI) * arcHeight + (projectile.type === 'frost' ? Math.sin(time * 9) * 0.09 : 0),
        z
      );
      orb.current.rotation.y = Math.atan2(x - projectile.startX, z - projectile.startZ);
      if (projectile.type === 'frost') orb.current.rotation.z = time * 2;
      const pulse = 1 + Math.sin(time * 12 + projectile.id) * 0.1;
      orb.current.scale.setScalar(projectile.type === 'cannon' ? pulse * 1.18 : pulse);
    }

    if (trail.current && orb.current) {
      trail.current.position.copy(orb.current.position);
      trail.current.rotation.y = orb.current.rotation.y;
      const material = trail.current.material as MeshBasicMaterial;
      material.opacity = 0.28 + Math.sin(time * 18) * 0.08;
      trail.current.visible = projectile.type === 'ballista' || projectile.type === 'cannon' || projectile.type === 'wing';
    }

    if (beam.current && target) {
      const { start, end, direction, up } = vectors;
      start.set(projectile.startX, 1.3, projectile.startZ);
      end.set(target.x, 1.25, target.z);
      direction.copy(end).sub(start);
      const length = direction.length();
      beam.current.position.copy(start).add(end).multiplyScalar(0.5);
      beam.current.quaternion.setFromUnitVectors(up, direction.normalize());
      beam.current.scale.y = length;
      beam.current.visible = projectile.type === 'arc';
      const material = beam.current.material as MeshBasicMaterial;
      material.opacity = 0.2 + (Math.sin(time * 30 + projectile.id) + 1) * 0.18;
    }
    if (chain.current && target) {
      let chained: EnemyData | null = null;
      let nearest = 2.2 * 2.2;
      for (const enemy of enemies) {
        if (enemy.id === target.id) continue;
        const distance = (enemy.x - target.x) ** 2 + (enemy.z - target.z) ** 2;
        if (distance < nearest) {
          nearest = distance;
          chained = enemy;
        }
      }
      chain.current.visible = projectile.type === 'arc' && !!chained;
      if (chained) {
        const { start, end, direction, up } = vectors;
        start.set(target.x, 1.25, target.z);
        end.set(chained.x, 1.25, chained.z);
        direction.copy(end).sub(start);
        const length = direction.length();
        chain.current.position.copy(start).add(end).multiplyScalar(0.5);
        chain.current.quaternion.setFromUnitVectors(up, direction.normalize());
        chain.current.scale.y = length;
        (chain.current.material as MeshBasicMaterial).opacity = 0.2 + Math.abs(Math.sin(time * 32 + projectile.id)) * 0.48;
      }
    }
  });

  const radius = projectile.type === 'cannon' ? 0.18 : projectile.type === 'ballista' ? 0.1 : 0.14;
  return <group>
    <mesh ref={orb} position={[projectile.x, 1.08, projectile.z]}>
      {projectile.type === 'ballista' ? <boxGeometry args={[0.08, 0.08, 0.46]} /> : projectile.type === 'wing' ? <octahedronGeometry args={[radius, 0]} /> : <sphereGeometry args={[radius, 12, 12]} />}
      <meshBasicMaterial color={projectile.type === 'cannon' ? '#ffb536' : projectile.color} toneMapped={false} />
    </mesh>
    <mesh ref={trail} position={[projectile.x, 1.08, projectile.z]}>
      <sphereGeometry args={[projectile.type === 'ballista' ? 0.12 : 0.22, 8, 8]} />
      <meshBasicMaterial color={projectile.type === 'ballista' ? '#ff8a32' : projectile.color} transparent opacity={0.3} depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh ref={beam} visible={false}>
      <cylinderGeometry args={[0.025, 0.015, 1, 5]} />
      <meshBasicMaterial color={projectile.color} transparent opacity={0.3} depthWrite={false} />
    </mesh>
    <mesh ref={chain} visible={false}>
      <cylinderGeometry args={[0.018, 0.01, 1, 4]} />
      <meshBasicMaterial color="#c6f7ff" transparent opacity={0.3} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>;
}
