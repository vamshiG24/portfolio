"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type ProjectStageProps = {
  slug: string;
  light: boolean;
};

const SLUG_ORDER = [
  "agentic-rag",
  "secure-digital-evidence",
  "job-radar",
  "jarvis",
  "seizure-detection",
  "biosecure-access",
] as const;

const SLUG_COLORS: Record<string, { dark: string; light: string }> = {
  "agentic-rag": { dark: "#ffa347", light: "#c52b3b" },
  "secure-digital-evidence": { dark: "#34d399", light: "#0d9488" },
  "job-radar": { dark: "#fbbf24", light: "#d97706" },
  jarvis: { dark: "#a78bfa", light: "#7c3aed" },
  "seizure-detection": { dark: "#2dd4bf", light: "#0891b2" },
  "biosecure-access": { dark: "#f472b6", light: "#be185d" },
};

function ArtifactRig({ slug, light }: ProjectStageProps) {
  const slugRef = useRef(slug);
  const lightRef = useRef(light);
  const spinBurst = useRef(0);
  const prevSlug = useRef(slug);

  if (prevSlug.current !== slug) {
    prevSlug.current = slug;
    spinBurst.current = 1;
  }
  slugRef.current = slug;
  lightRef.current = light;

  const root = useRef<THREE.Group>(null);
  const subGroups = useRef<(THREE.Group | null)[]>([]);
  const pedestal1 = useRef<THREE.Mesh>(null);
  const pedestal2 = useRef<THREE.Mesh>(null);
  const radarBeam = useRef<THREE.Mesh>(null);
  const jarvisRingA = useRef<THREE.Mesh>(null);
  const jarvisRingB = useRef<THREE.Mesh>(null);
  const irisA = useRef<THREE.Mesh>(null);
  const irisB = useRef<THREE.Mesh>(null);
  const eegTop = useRef<(THREE.Mesh | null)[]>([]);
  const eegBot = useRef<(THREE.Mesh | null)[]>([]);
  const dustRef = useRef<THREE.Points>(null);
  const accentLight = useRef<THREE.PointLight>(null);

  const colorState = useMemo(() => ({ current: new THREE.Color("#ffa347"), target: new THREE.Color("#ffa347") }), []);
  const sharedOrbGeo = useMemo(() => new THREE.OctahedronGeometry(0.15, 0), []);
  const sharedWaveGeo = useMemo(() => new THREE.SphereGeometry(0.056, 12, 12), []);

  useEffect(() => {
    return () => {
      sharedOrbGeo.dispose();
      sharedWaveGeo.dispose();
    };
  }, [sharedOrbGeo, sharedWaveGeo]);

  const fiveAgents = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * 1.24, Math.sin(a * 2) * 0.26, Math.sin(a) * 1.24);
      }),
    [],
  );

  const agentLinks = useMemo(() => {
    const coords: number[] = [];
    for (let i = 0; i < fiveAgents.length; i++) {
      const a = fiveAgents[i];
      const b = fiveAgents[(i + 1) % fiveAgents.length];
      coords.push(0, 0, 0, a.x, a.y, a.z);
      coords.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    return new Float32Array(coords);
  }, [fiveAgents]);

  const eegXs = useMemo(() => Array.from({ length: 12 }, (_, i) => -1.35 + (i / 11) * 2.7), []);

  const radarTargets = useMemo(
    () => [
      new THREE.Vector3(0.58, 0.42, 0.05),
      new THREE.Vector3(-0.74, 0.24, 0.05),
      new THREE.Vector3(0.28, -0.78, 0.05),
    ],
    [],
  );

  const stardust = useMemo(() => {
    const count = 64;
    const coords = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (3 - Math.sqrt(5)) * i * 2.2;
      const r = 1.85 + ((i * 29) % 9) * 0.09;
      coords[i * 3] = r * Math.cos(theta) * Math.sin(phi);
      coords[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      coords[i * 3 + 2] = r * Math.cos(phi);
    }
    return coords;
  }, []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const activeSlug = slugRef.current;
    const isLight = lightRef.current;

    const palette = SLUG_COLORS[activeSlug] ?? SLUG_COLORS["agentic-rag"];
    colorState.target.set(isLight ? palette.light : palette.dark);
    colorState.current.lerp(colorState.target, 1 - Math.exp(-delta * 7));

    if (accentLight.current) accentLight.current.color.copy(colorState.current);

    spinBurst.current = THREE.MathUtils.lerp(spinBurst.current, 0, 1 - Math.exp(-delta * 5));
    if (root.current) root.current.rotation.y += delta * (0.42 + spinBurst.current * 4.2);
    if (dustRef.current) dustRef.current.rotation.y -= delta * 0.14;

    if (pedestal1.current) pedestal1.current.rotation.z += delta * 0.3;
    if (pedestal2.current) pedestal2.current.rotation.z -= delta * 0.22;
    if (radarBeam.current) radarBeam.current.rotation.z -= delta * 2.4;
    if (jarvisRingA.current) jarvisRingA.current.rotation.z += delta * 0.65;
    if (jarvisRingB.current) jarvisRingB.current.rotation.z -= delta * 0.5;
    if (irisA.current) irisA.current.rotation.z += delta * 0.55;
    if (irisB.current) irisB.current.rotation.z -= delta * 0.7;

    for (let i = 0; i < eegXs.length; i++) {
      const topMesh = eegTop.current[i];
      const botMesh = eegBot.current[i];
      const wave = Math.sin(t * 4.4 - i * 0.58) * 0.38 + Math.cos(t * 7.2 + i * 0.85) * 0.14;
      if (topMesh) {
        topMesh.position.y = wave;
        topMesh.scale.setScalar(0.85 + Math.abs(wave) * 0.75);
      }
      if (botMesh) {
        botMesh.position.y = -wave * 0.82;
        botMesh.scale.setScalar(0.75 + Math.abs(wave) * 0.6);
      }
    }

    const scaleSmooth = 1 - Math.exp(-delta * 10);
    for (let idx = 0; idx < SLUG_ORDER.length; idx++) {
      const g = subGroups.current[idx];
      if (!g) continue;
      const target = SLUG_ORDER[idx] === activeSlug ? 1 : 0;
      const next = THREE.MathUtils.lerp(g.scale.x, target, scaleSmooth);
      g.scale.setScalar(next);
      g.visible = next > 0.015;
    }
  });

  const activeHex = (SLUG_COLORS[slug] ?? SLUG_COLORS["agentic-rag"])[light ? "light" : "dark"];
  const wireTint = light ? "#64748b" : "#94a3b8";

  return (
    <>
      <pointLight ref={accentLight} position={[2.6, 2.8, 3.2]} intensity={3.4} color={activeHex} />
      <Float speed={1.15} floatIntensity={0.26} rotationIntensity={0.14}>
        <group ref={root}>
          {/* 0: Agentic RAG — Supervisor prism + 5 linked orbiting agents */}
          <group
            ref={el => {
              subGroups.current[0] = el;
            }}
            scale={slug === "agentic-rag" ? 1 : 0}
          >
            <mesh>
              <icosahedronGeometry args={[0.52, 0]} />
              <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={1.25} metalness={0.35} roughness={0.18} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0.25, 0]}>
              <torusGeometry args={[1.24, 0.015, 12, 72]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.52} />
            </mesh>
            <lineSegments>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[agentLinks, 3]} />
              </bufferGeometry>
              <lineBasicMaterial color={activeHex} transparent opacity={0.55} />
            </lineSegments>
            {fiveAgents.map((pos, i) => (
              <mesh key={i} geometry={sharedOrbGeo} position={pos}>
                <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={0.95} roughness={0.22} />
              </mesh>
            ))}
          </group>

          {/* 1: Secure Digital Evidence — Triple nested cryptographic cube vault */}
          <group
            ref={el => {
              subGroups.current[1] = el;
            }}
            scale={slug === "secure-digital-evidence" ? 1 : 0}
          >
            <mesh rotation={[0.42, 0.52, 0]}>
              <boxGeometry args={[0.84, 0.84, 0.84]} />
              <meshPhysicalMaterial color={activeHex} metalness={0.35} roughness={0.16} transparent opacity={0.34} />
            </mesh>
            <mesh rotation={[0.42, 0.52, 0]}>
              <boxGeometry args={[1.22, 1.22, 1.22]} />
              <meshBasicMaterial color={activeHex} wireframe transparent opacity={0.78} />
            </mesh>
            <mesh rotation={[-0.35, 0.2, 0.6]}>
              <octahedronGeometry args={[0.46, 0]} />
              <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={1.4} />
            </mesh>
            <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
              <torusGeometry args={[1.42, 0.012, 10, 72]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.42} />
            </mesh>
          </group>

          {/* 2: Job Radar — Spinning 3D radar dish, sweep beam, and target blips */}
          <group
            ref={el => {
              subGroups.current[2] = el;
            }}
            scale={slug === "job-radar" ? 1 : 0}
            rotation={[-0.45, 0, 0]}
          >
            <mesh>
              <torusGeometry args={[1.26, 0.018, 12, 84]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.7} />
            </mesh>
            <mesh>
              <torusGeometry args={[0.84, 0.016, 12, 64]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.5} />
            </mesh>
            <mesh>
              <torusGeometry args={[0.42, 0.014, 12, 48]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.4} />
            </mesh>
            <mesh ref={radarBeam} position={[0, 0, 0.02]}>
              <ringGeometry args={[0.12, 1.26, 32, 1, 0, Math.PI / 2.8]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.44} side={THREE.DoubleSide} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.15, 16, 16]} />
              <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={1.65} />
            </mesh>
            {radarTargets.map((pos, i) => (
              <mesh key={i} position={pos}>
                <sphereGeometry args={[0.072, 12, 12]} />
                <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={1.9} />
              </mesh>
            ))}
          </group>

          {/* 3: Jarvis — Local neural harmonic torus-knot core + dual frequency rings */}
          <group
            ref={el => {
              subGroups.current[3] = el;
            }}
            scale={slug === "jarvis" ? 1 : 0}
          >
            <mesh>
              <torusKnotGeometry args={[0.56, 0.14, 96, 16, 2, 3]} />
              <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={1} metalness={0.35} roughness={0.2} />
            </mesh>
            <mesh ref={jarvisRingA} rotation={[Math.PI / 3, 0.4, 0]}>
              <torusGeometry args={[1.18, 0.014, 10, 80]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.54} />
            </mesh>
            <mesh ref={jarvisRingB} rotation={[-Math.PI / 3, -0.35, 0]}>
              <torusGeometry args={[1.38, 0.011, 10, 80]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.34} />
            </mesh>
          </group>

          {/* 4: Seizure Detection — Dual antiphase 3D EEG sine wave lattice */}
          <group
            ref={el => {
              subGroups.current[4] = el;
            }}
            scale={slug === "seizure-detection" ? 1 : 0}
          >
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, 2.8, 8]} />
              <meshBasicMaterial color={wireTint} transparent opacity={0.35} />
            </mesh>
            {eegXs.map((x, i) => (
              <mesh
                key={"t-" + i}
                ref={el => {
                  eegTop.current[i] = el;
                }}
                geometry={sharedWaveGeo}
                position={[x, 0, Math.sin(i * 0.5) * 0.34]}
              >
                <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={1.35} />
              </mesh>
            ))}
            {eegXs.map((x, i) => (
              <mesh
                key={"b-" + i}
                ref={el => {
                  eegBot.current[i] = el;
                }}
                geometry={sharedWaveGeo}
                position={[x, 0, -Math.sin(i * 0.5) * 0.34]}
              >
                <meshStandardMaterial color={wireTint} emissive={activeHex} emissiveIntensity={0.55} />
              </mesh>
            ))}
          </group>

          {/* 5: BioSecure Access — Triple segmented biometric iris rings + optical sphere */}
          <group
            ref={el => {
              subGroups.current[5] = el;
            }}
            scale={slug === "biosecure-access" ? 1 : 0}
          >
            <mesh>
              <sphereGeometry args={[0.38, 24, 24]} />
              <meshStandardMaterial color={activeHex} emissive={activeHex} emissiveIntensity={1.45} metalness={0.4} roughness={0.14} />
            </mesh>
            <mesh ref={irisA} rotation={[0.3, 0.2, 0]}>
              <torusGeometry args={[0.74, 0.032, 12, 6, 5.2]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.82} />
            </mesh>
            <mesh ref={irisB} rotation={[-0.4, 0.5, 0.4]}>
              <torusGeometry args={[1.08, 0.024, 12, 8, 5.4]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.56} />
            </mesh>
            <mesh rotation={[0.6, -0.35, 0]}>
              <torusGeometry args={[1.38, 0.014, 10, 48]} />
              <meshBasicMaterial color={activeHex} transparent opacity={0.32} />
            </mesh>
          </group>

          {/* Ambient floating particles */}
          <points ref={dustRef}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[stardust, 3]} />
            </bufferGeometry>
            <pointsMaterial color={activeHex} size={0.032} transparent opacity={0.48} sizeAttenuation />
          </points>
        </group>
      </Float>

      {/* Architectural holographic base pedestal */}
      <group position={[0, -1.36, 0]}>
        <mesh ref={pedestal1} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.45, 0.012, 8, 96]} />
          <meshBasicMaterial color={activeHex} transparent opacity={0.38} />
        </mesh>
        <mesh ref={pedestal2} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.06, 0.008, 8, 64]} />
          <meshBasicMaterial color={wireTint} transparent opacity={0.28} />
        </mesh>
      </group>
    </>
  );
}

export default function ProjectStageScene({ slug, light }: ProjectStageProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.45, 4.45], fov: 44 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      fallback={<div className="skills-orb-placeholder" />}
      aria-hidden="true"
    >
      <ambientLight intensity={1.55} />
      <directionalLight position={[4, 5, 4]} intensity={2.2} />
      <Suspense fallback={null}>
        <ArtifactRig slug={slug} light={light} />
        <OrbitControls enableZoom={false} enablePan={false} enableDamping dampingFactor={0.07} rotateSpeed={0.72} />
      </Suspense>
    </Canvas>
  );
}

