"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";

function Constellation({ light, active }: { light: boolean; active: number }) {
  const group = useRef<THREE.Group>(null);
  const points = useMemo(() => Array.from({ length: 30 }, (_, i) => {
    const phi = Math.acos(1 - 2 * (i + 0.5) / 30);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    return new THREE.Vector3(1.7 * Math.cos(theta) * Math.sin(phi), 1.7 * Math.sin(theta) * Math.sin(phi), 1.7 * Math.cos(phi));
  }), []);
  const lines = useMemo(() => {
    const coords: number[] = [];
    points.forEach((a, i) => points.forEach((b, j) => {
      if (j > i && a.distanceTo(b) < 1.03) coords.push(...a.toArray(), ...b.toArray());
    }));
    return new Float32Array(coords);
  }, [points]);
  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.065;
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, active >= 0 ? 0.12 : 0, delta);
    }
  });
  const accent = light ? "#c52b3b" : "#ff9d42";
  return (
    <Float speed={0.7} floatIntensity={0.18} rotationIntensity={0.08}>
      <group ref={group} rotation={[0.13, 0.4, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.72, 0]} />
          <meshPhysicalMaterial color={accent} metalness={0.3} roughness={0.2} transparent opacity={0.24} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.74, 0]} />
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.6} />
        </mesh>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[lines, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color={light ? "#718095" : "#8a9bb7"} transparent opacity={0.24} />
        </lineSegments>
        {points.map((point, i) => (
          <mesh key={i} position={point} scale={i === active ? 1.8 : 1}>
            <sphereGeometry args={[0.046, 12, 12]} />
            <meshStandardMaterial color={i === active ? accent : light ? "#718095" : "#99a7be"} emissive={i === active ? accent : "#000000"} emissiveIntensity={i === active ? 1.5 : 0} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

export default function SkillsScene({ light, active }: { light: boolean; active: number }) {
  return (
    <Canvas camera={{ position: [0, 0, 5.6], fov: 45 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }} fallback={<div className="skills-orb-placeholder" />} aria-hidden="true">
      <ambientLight intensity={1.8} />
      <directionalLight position={[4, 5, 3]} intensity={3} />
      <Suspense fallback={null}><Constellation light={light} active={active} /></Suspense>
    </Canvas>
  );
}
