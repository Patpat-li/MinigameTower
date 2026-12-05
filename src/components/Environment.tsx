import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Group, InstancedMesh, Mesh, Object3D, PointLight } from 'three';
import { useFrame } from '@react-three/fiber';
import { PATH_LENGTH, getPathDecorations, samplePath } from '../game/path';

function Torch({ position }: { position: [number, number, number] }) {
  const flame = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const flicker = 0.82 + Math.sin(clock.elapsedTime * 13 + position[2]) * 0.13 + Math.sin(clock.elapsedTime * 23) * 0.06;
    if (flame.current) flame.current.scale.set(0.82 + flicker * 0.2, flicker, 0.82 + flicker * 0.2);
    if (light.current) light.current.intensity = 2.1 + flicker * 1.7;
  });
  return <group position={position}>
    <mesh position={[0, 0.28, 0]} castShadow><cylinderGeometry args={[0.06, 0.08, 0.55, 7]} /><meshStandardMaterial color="#54382b" roughness={0.9} /></mesh>
    <mesh ref={flame} position={[0, 0.62, 0]}><sphereGeometry args={[0.13, 8, 8]} /><meshBasicMaterial color="#ff9b3d" toneMapped={false} /></mesh>
    <pointLight ref={light} position={[0, 0.72, 0]} color="#ff7439" intensity={3} distance={5} />
  </group>;
}

function Banner({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const cloth = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (cloth.current) cloth.current.rotation.z = Math.sin(clock.elapsedTime * 2.2 + position[2]) * 0.08;
  });
  return <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 1.2, 0]} castShadow><cylinderGeometry args={[0.035, 0.045, 2.5, 6]} /><meshStandardMaterial color="#786346" metalness={0.35} roughness={0.65} /></mesh>
    <mesh ref={cloth} position={[0.31, 1.05, 0]} castShadow><boxGeometry args={[0.62, 0.95, 0.045]} /><meshStandardMaterial color="#123c70" roughness={0.82} metalness={0.05} /></mesh>
    <mesh position={[0.31, 1.03, 0.03]}><boxGeometry args={[0.09, 0.44, 0.015]} /><meshBasicMaterial color="#d7bb79" /></mesh>
    <mesh position={[0.31, 1.03, 0.04]}><boxGeometry args={[0.34, 0.07, 0.015]} /><meshBasicMaterial color="#d7bb79" /></mesh>
  </group>;
}

function Ember({ index }: { index: number }) {
  const ref = useRef<Group>(null);
  const seed = useMemo(() => ({
    x: ((index * 37) % 190) / 10 - 9.5,
    y: ((index * 19) % 42) / 10,
    z: ((index * 53) % 140) / 10 - 7,
    drift: 0.12 + (index % 5) * 0.045
  }), [index]);
  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    ref.current.position.y += delta * seed.drift;
    ref.current.position.x += Math.sin(clock.elapsedTime * 1.4 + index) * delta * 0.08;
    if (ref.current.position.y > 4.7) {
      ref.current.position.set(seed.x, 0.25, seed.z);
    }
  });
  return <group ref={ref} position={[seed.x, seed.y, seed.z]}>
    <mesh scale={0.045 + (index % 3) * 0.012}><sphereGeometry args={[1, 5, 5]} /><meshBasicMaterial color={index % 4 === 0 ? '#ffd78c' : '#f17841'} toneMapped={false} /></mesh>
  </group>;
}

function MistBank({ position, offset }: { position: [number, number, number]; offset: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.x = position[0] + Math.sin(clock.elapsedTime * 0.16 + offset) * 1.4;
    ref.current.position.z = position[2] + Math.cos(clock.elapsedTime * 0.12 + offset) * 0.45;
  });
  return <group ref={ref} position={position}>
    {[0, 1, 2].map(index => <mesh key={index} position={[(index - 1) * 0.85, 0, index % 2 ? 0.18 : -0.18]} scale={[1.5, 0.17, 0.44]}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshBasicMaterial color="#9ab4c7" transparent opacity={0.075} depthWrite={false} />
    </mesh>)}
  </group>;
}

function CastleGate() {
  return <group>
    <mesh position={[10.35, 1.55, -5.05]} castShadow receiveShadow><boxGeometry args={[0.9, 3.1, 5.9]} /><meshStandardMaterial color="#343948" roughness={0.9} /></mesh>
    <mesh position={[10.35, 1.55, 5.05]} castShadow receiveShadow><boxGeometry args={[0.9, 3.1, 5.9]} /><meshStandardMaterial color="#343948" roughness={0.9} /></mesh>
    {[-1.88, 1.88].map(z => <mesh key={z} position={[10.27, 1.85, z]} castShadow><boxGeometry args={[1.15, 3.7, 0.62]} /><meshStandardMaterial color="#55505a" roughness={0.82} /></mesh>)}
    <mesh position={[10.25, 3.48, 0]} castShadow><boxGeometry args={[1.22, 0.62, 4.36]} /><meshStandardMaterial color="#625b64" roughness={0.82} /></mesh>
    <mesh position={[9.88, 1.36, 0]}><boxGeometry args={[0.12, 2.36, 3.2]} /><meshStandardMaterial color="#090c14" roughness={1} /></mesh>
    {Array.from({ length: 11 }, (_, index) => <mesh key={index} position={[9.78, 1.28, -1.42 + index * 0.284]} castShadow>
      <boxGeometry args={[0.1, 2.18, 0.065]} />
      <meshStandardMaterial color="#72624e" metalness={0.55} roughness={0.48} />
    </mesh>)}
    {Array.from({ length: 2 }, (_, index) => <mesh key={index} position={[9.77, 1.29, index === 0 ? -1.65 : 1.65]} castShadow><boxGeometry args={[0.1, 0.13, 0.13]} /><meshStandardMaterial color="#a18356" metalness={0.65} /></mesh>)}
    {Array.from({ length: 18 }, (_, index) => <mesh key={`merlon-${index}`} position={[10.35, 3.35, -7.65 + index * 0.9]} castShadow>
      <boxGeometry args={[0.72, 0.44, 0.5]} />
      <meshStandardMaterial color="#4b4a55" roughness={0.82} />
    </mesh>)}
    {[-6.5, 6.5].map(z => <group key={z} position={[10.2, 0, z]}>
      <mesh position={[0, 2.15, 0]} castShadow><cylinderGeometry args={[0.78, 0.94, 3.5, 10]} /><meshStandardMaterial color="#464653" roughness={0.84} /></mesh>
      <mesh position={[0, 3.92, 0]} castShadow><coneGeometry args={[1.05, 0.95, 8]} /><meshStandardMaterial color="#164471" metalness={0.32} roughness={0.46} /></mesh>
      <mesh position={[0, 3.12, 0]}><torusGeometry args={[0.78, 0.055, 8, 20]} /><meshStandardMaterial color="#7d704f" metalness={0.55} /></mesh>
    </group>)}
    <mesh position={[10.11, 4.03, 0]} castShadow><boxGeometry args={[1.8, 0.4, 3.4]} /><meshStandardMaterial color="#494653" roughness={0.8} /></mesh>
    <mesh position={[9.14, 4.04, 0]}><octahedronGeometry args={[0.42, 0]} /><meshStandardMaterial color="#b6934f" metalness={0.65} roughness={0.34} emissive="#6c411b" emissiveIntensity={0.4} /></mesh>
    <Banner position={[9.76, 1.78, -2.35]} rotation={Math.PI / 2} />
    <Banner position={[9.76, 1.78, 2.35]} rotation={Math.PI / 2} />
    <Torch position={[9.55, 1.63, -2.65]} />
    <Torch position={[9.55, 1.63, 2.65]} />
    <Torch position={[9.55, 2.3, -6.5]} />
    <Torch position={[9.55, 2.3, 6.5]} />
  </group>;
}

function Waterfall() {
  const sheet = useRef<Mesh>(null);
  const glimmer = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (sheet.current) sheet.current.position.y = 1.12 + Math.sin(time * 2.4) * 0.035;
    if (glimmer.current) glimmer.current.position.z = -6.5 + Math.sin(time * 1.7) * 0.12;
  });
  return <group>
    <mesh position={[-1.55, 2.35, -6.45]} castShadow><boxGeometry args={[2.8, 0.62, 1.55]} /><meshStandardMaterial color="#414954" roughness={0.9} /></mesh>
    <mesh ref={sheet} rotation={[0, Math.PI / 2, 0]} position={[-1.25, 1.12, -6.45]}>
      <planeGeometry args={[2.3, 2.35, 1, 5]} />
      <meshBasicMaterial color="#3f9fbd" transparent opacity={0.58} side={2} depthWrite={false} />
    </mesh>
    <mesh ref={glimmer} rotation={[0, Math.PI / 2, 0]} position={[-1.22, 1.12, -6.5]}>
      <planeGeometry args={[2.25, 0.22]} />
      <meshBasicMaterial color="#9beeff" transparent opacity={0.48} side={2} depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh position={[-1.22, 0.05, -6.45]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.5, 24]} /><meshBasicMaterial color="#2184a3" transparent opacity={0.35} depthWrite={false} /></mesh>
    <pointLight position={[-1.4, 1.1, -6.5]} color="#44cfff" intensity={3} distance={5} />
  </group>;
}

type FencePoint = ReturnType<typeof getPathDecorations>[number];

function CobblestonePath() {
  const instance = useRef<InstancedMesh>(null);
  const stones = useMemo(() => {
    const result: Array<{ x: number; z: number; yaw: number; color: string }> = [];
    for (let distance = 0.28; distance < PATH_LENGTH; distance += 0.72) {
      const point = samplePath(distance, { x: 0, z: 0, tangentX: 0, tangentZ: 0, heading: 0 });
      for (let row = -1; row <= 1; row++) {
        result.push({
          x: point.x + point.tangentZ * row * 0.67,
          z: point.z - point.tangentX * row * 0.67,
          yaw: point.heading,
          color: ['#515361', '#64606a', '#414958', '#706b6a'][(result.length * 7) % 4]
        });
      }
    }
    return result;
  }, []);

  useLayoutEffect(() => {
    if (!instance.current) return;
    const dummy = new Object3D();
    const color = new Color();
    stones.forEach((stone, index) => {
      dummy.position.set(stone.x, -0.012, stone.z);
      dummy.rotation.set(0, stone.yaw, 0);
      dummy.scale.set(1, 1, index % 4 === 0 ? 1.08 : 1);
      dummy.updateMatrix();
      instance.current?.setMatrixAt(index, dummy.matrix);
      instance.current?.setColorAt(index, color.set(stone.color));
    });
    instance.current.instanceMatrix.needsUpdate = true;
    if (instance.current.instanceColor) instance.current.instanceColor.needsUpdate = true;
  }, [stones]);

  return <instancedMesh ref={instance} args={[undefined, undefined, stones.length]} receiveShadow castShadow>
    <boxGeometry args={[0.62, 0.08, 0.68]} />
    <meshStandardMaterial color="#ffffff" roughness={0.91} />
  </instancedMesh>;
}

function PalisadeSide({ points }: { points: FencePoint[] }) {
  const posts = useRef<InstancedMesh>(null);
  const rails = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!posts.current || !rails.current) return;
    const dummy = new Object3D();
    points.forEach((point, index) => {
      dummy.position.set(point.x, 0.38, point.z);
      dummy.rotation.set(0, point.yaw, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      posts.current?.setMatrixAt(index, dummy.matrix);
      for (let rail = 0; rail < 2; rail++) {
        dummy.position.y = rail === 0 ? 0.26 : 0.58;
        dummy.updateMatrix();
        rails.current?.setMatrixAt(index * 2 + rail, dummy.matrix);
      }
    });
    posts.current.instanceMatrix.needsUpdate = true;
    rails.current.instanceMatrix.needsUpdate = true;
  }, [points]);

  return <>
    <instancedMesh ref={posts} args={[undefined, undefined, points.length]} castShadow receiveShadow>
      <boxGeometry args={[0.2, 0.8, 0.2]} />
      <meshStandardMaterial color="#68442f" roughness={0.92} />
    </instancedMesh>
    <instancedMesh ref={rails} args={[undefined, undefined, points.length * 2]} castShadow>
      <boxGeometry args={[0.14, 0.15, 0.92]} />
      <meshStandardMaterial color="#805537" roughness={0.9} />
    </instancedMesh>
  </>;
}

function Environment() {
  const leftFence = useMemo(() => getPathDecorations(0.82, 1.62, 1), []);
  const rightFence = useMemo(() => getPathDecorations(0.82, 1.62, -1), []);

  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow>
      <planeGeometry args={[22, 16]} />
      <meshStandardMaterial color="#182322" roughness={1} />
    </mesh>
    <mesh position={[0, -0.12, 0]} receiveShadow><boxGeometry args={[22, 0.22, 16]} /><meshStandardMaterial color="#252a31" roughness={0.95} /></mesh>
    <CobblestonePath />
    <PalisadeSide points={leftFence} />
    <PalisadeSide points={rightFence} />
    <CastleGate />
    <Waterfall />
    {Array.from({ length: 34 }, (_, index) => <Ember key={index} index={index} />)}
    <MistBank position={[-2.8, 0.36, -4.1]} offset={0.4} />
    <MistBank position={[4.2, 0.3, 3.4]} offset={2.2} />
    <MistBank position={[-7, 0.28, 1.4]} offset={4.1} />
  </>;
}

export default memo(Environment);
