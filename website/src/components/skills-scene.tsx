"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

type SkillsSceneProps = {
  light: boolean;
  items: string[];
  active: number;
  filteredIndices: number[];
  onHoverNode?: (index: number) => void;
  onSelectNode?: (index: number) => void;
};

const RADIUS = 1.92;

function Constellation({ light, items, active, filteredIndices, onHoverNode, onSelectNode }: SkillsSceneProps) {
  const { gl } = useThree();
  const group = useRef<THREE.Group>(null);
  const innerCore = useRef<THREE.Mesh>(null);
  const ring1 = useRef<THREE.Group>(null);
  const ring2 = useRef<THREE.Group>(null);
  const ring3 = useRef<THREE.Mesh>(null);
  const pulseRing = useRef<THREE.Mesh>(null);
  const pulseMat = useRef<THREE.MeshBasicMaterial>(null);
  const nodeRefs = useRef<(THREE.Mesh | null)[]>([]);
  const nodeMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const activeLinesGeom = useRef<THREE.BufferGeometry>(null);
  const activeLinesMat = useRef<THREE.LineBasicMaterial>(null);
  const hoverCb = useRef(onHoverNode);
  const selectCb = useRef(onSelectNode);
  hoverCb.current = onHoverNode;
  selectCb.current = onSelectNode;

  const activeRef = useRef(active);
  const lightRef = useRef(light);
  const filteredSet = useMemo(() => new Set(filteredIndices), [filteredIndices]);
  const filteredSetRef = useRef(filteredSet);
  activeRef.current = active;
  lightRef.current = light;
  filteredSetRef.current = filteredSet;

  const count = items.length;

  const points = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        return new THREE.Vector3(
          RADIUS * Math.cos(theta) * Math.sin(phi),
          RADIUS * Math.sin(theta) * Math.sin(phi),
          RADIUS * Math.cos(phi),
        );
      }),
    [count],
  );

  const pairs = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        if (points[i].distanceTo(points[j]) < 1.18) out.push([i, j]);
      }
    }
    return out;
  }, [points]);

  const baseLines = useMemo(() => {
    const coords: number[] = [];
    for (const [i, j] of pairs) coords.push(...points[i].toArray(), ...points[j].toArray());
    return new Float32Array(coords);
  }, [pairs, points]);

  const maxActiveVerts = (pairs.length + 1) * 2;
  const activeBuffer = useMemo(() => new Float32Array(maxActiveVerts * 3), [maxActiveVerts]);

  const sharedSphere = useMemo(() => new THREE.SphereGeometry(0.056, 16, 16), []);
  useEffect(() => () => sharedSphere.dispose(), [sharedSphere]);

  const stardust = useMemo(() => {
    const dustCount = 84;
    const coords = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / dustCount);
      const theta = Math.PI * (3 - Math.sqrt(5)) * i * 2.1;
      const r = 2.25 + ((i * 37) % 10) * 0.08;
      coords[i * 3] = r * Math.cos(theta) * Math.sin(phi);
      coords[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      coords[i * 3 + 2] = r * Math.cos(phi);
    }
    return coords;
  }, []);

  const palette = useMemo(
    () => ({
      accentDark: new THREE.Color("#ffa347"),
      accentLight: new THREE.Color("#c52b3b"),
      inFilterDark: new THREE.Color("#d9e2f2"),
      inFilterLight: new THREE.Color("#3e4c63"),
      idleDark: new THREE.Color("#99a8c0"),
      idleLight: new THREE.Color("#7a8699"),
      black: new THREE.Color("#000000"),
      lastActive: -2,
      lastFilterRef: null as Set<number> | null,
      ringPos: new THREE.Vector3(),
      ringOpacity: 0,
    }),
    [],
  );

  // Update the pre-allocated active tether buffer in place whenever active skill or filter changes
  useEffect(() => {
    const geom = activeLinesGeom.current;
    if (!geom) return;
    let cursor = 0;
    const writeEdge = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
      activeBuffer[cursor++] = ax;
      activeBuffer[cursor++] = ay;
      activeBuffer[cursor++] = az;
      activeBuffer[cursor++] = bx;
      activeBuffer[cursor++] = by;
      activeBuffer[cursor++] = bz;
    };
    if (active >= 0 && points[active]) {
      const p = points[active];
      writeEdge(0, 0, 0, p.x, p.y, p.z);
      for (const [i, j] of pairs) {
        if (i === active || j === active) {
          writeEdge(points[i].x, points[i].y, points[i].z, points[j].x, points[j].y, points[j].z);
        }
      }
    } else if (filteredSet.size < count) {
      for (const [i, j] of pairs) {
        if (filteredSet.has(i) && filteredSet.has(j)) {
          writeEdge(points[i].x, points[i].y, points[i].z, points[j].x, points[j].y, points[j].z);
        }
      }
    }
    const posAttr = geom.getAttribute("position") as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
    geom.setDrawRange(0, cursor / 3);
  }, [active, activeBuffer, count, filteredSet, pairs, points]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const act = activeRef.current;
    const isLight = lightRef.current;
    const fSet = filteredSetRef.current;
    const accentColor = isLight ? palette.accentLight : palette.accentDark;
    const inFilterColor = isLight ? palette.inFilterLight : palette.inFilterDark;
    const idleColor = isLight ? palette.idleLight : palette.idleDark;
    const smooth = 1 - Math.exp(-delta * 10);

    if (group.current) {
      group.current.rotation.y += delta * (act >= 0 ? 0.045 : 0.11);
      const targetTilt = act >= 0 ? 0.18 : 0.06;
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, targetTilt, 1 - Math.exp(-delta * 3.5));
    }
    if (innerCore.current) {
      innerCore.current.rotation.y -= delta * 0.72;
      innerCore.current.rotation.z += delta * 0.42;
      const beat = 1 + Math.sin(t * 2.6) * 0.07;
      const targetCore = act >= 0 ? beat * 1.15 : beat;
      const coreScale = THREE.MathUtils.lerp(innerCore.current.scale.x, targetCore, smooth);
      innerCore.current.scale.setScalar(coreScale);
    }
    if (ring1.current) ring1.current.rotation.z += delta * 0.42;
    if (ring2.current) ring2.current.rotation.z -= delta * 0.34;
    if (ring3.current) ring3.current.rotation.z += delta * 0.16;

    if (activeLinesMat.current) {
      const targetLineOp = act >= 0 ? 0.92 : fSet.size < count ? 0.7 : 0;
      activeLinesMat.current.opacity = THREE.MathUtils.lerp(activeLinesMat.current.opacity, targetLineOp, smooth);
    }

    if (pulseRing.current && pulseMat.current) {
      if (act >= 0 && points[act]) {
        if (palette.ringOpacity < 0.04) palette.ringPos.copy(points[act]);
        else palette.ringPos.lerp(points[act], 1 - Math.exp(-delta * 14));
        const cycle = (t * 1.35) % 1;
        pulseRing.current.position.copy(palette.ringPos);
        pulseRing.current.lookAt(0, 0, 0);
        pulseRing.current.scale.setScalar(0.75 + cycle * 1.9);
        palette.ringOpacity = THREE.MathUtils.lerp(palette.ringOpacity, (1 - cycle) * 0.85, 1 - Math.exp(-delta * 16));
      } else {
        palette.ringOpacity = THREE.MathUtils.lerp(palette.ringOpacity, 0, 1 - Math.exp(-delta * 12));
      }
      pulseMat.current.opacity = palette.ringOpacity;
      pulseRing.current.visible = palette.ringOpacity > 0.01;
    }

    for (let i = 0; i < points.length; i++) {
      const mesh = nodeRefs.current[i];
      const mat = nodeMats.current[i];
      if (!mesh || !mat) continue;
      const isAct = i === act;
      const inFilter = fSet.has(i);
      const targetScale = isAct ? 2.25 : inFilter ? 1.15 : 0.56;
      mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, targetScale, smooth));

      const targetCol = isAct ? accentColor : inFilter ? inFilterColor : idleColor;
      const targetEmissive = isAct ? accentColor : inFilter ? accentColor : palette.black;
      const targetEmissiveInt = isAct ? 2.1 : inFilter ? 0.35 : 0;
      const targetOp = isAct || inFilter ? 1 : 0.4;

      mat.color.lerp(targetCol, smooth);
      mat.emissive.lerp(targetEmissive, smooth);
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissiveInt, smooth);
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOp, smooth);
    }
  });

  const accent = light ? "#c52b3b" : "#ffa347";
  const secondary = light ? "#e11d48" : "#ff5d8f";
  const mutedLine = light ? "#718095" : "#8fa0bc";

  return (
    <Float speed={0.9} floatIntensity={0.22} rotationIntensity={0.1}>
      <group ref={group} rotation={[0.14, 0.38, 0]}>
        <mesh ref={innerCore}>
          <octahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.65} metalness={0.35} roughness={0.18} />
        </mesh>

        <mesh>
          <icosahedronGeometry args={[0.74, 0]} />
          <meshPhysicalMaterial color={accent} metalness={0.25} roughness={0.18} transparent opacity={0.22} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.77, 0]} />
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.58} />
        </mesh>

        <group rotation={[Math.PI / 3, 0.32, 0]}>
          <group ref={ring1}>
            <mesh>
              <torusGeometry args={[1.14, 0.011, 10, 84]} />
              <meshBasicMaterial color={accent} transparent opacity={0.5} />
            </mesh>
            <mesh position={[1.14, 0, 0]}>
              <sphereGeometry args={[0.042, 12, 12]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.8} />
            </mesh>
          </group>
        </group>

        <group rotation={[-Math.PI / 3.2, -0.45, 0.2]}>
          <group ref={ring2}>
            <mesh>
              <torusGeometry args={[1.44, 0.01, 10, 96]} />
              <meshBasicMaterial color={secondary} transparent opacity={0.38} />
            </mesh>
            <mesh position={[-1.44, 0, 0]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial color={secondary} emissive={secondary} emissiveIntensity={1.6} />
            </mesh>
          </group>
        </group>

        <mesh ref={ring3} rotation={[Math.PI / 2.2, -0.18, 0]}>
          <torusGeometry args={[2.26, 0.008, 8, 120]} />
          <meshBasicMaterial color={mutedLine} transparent opacity={0.26} />
        </mesh>

        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[stardust, 3]} />
          </bufferGeometry>
          <pointsMaterial color={accent} size={0.03} transparent opacity={0.48} sizeAttenuation />
        </points>

        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[baseLines, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color={mutedLine} transparent opacity={0.22} />
        </lineSegments>

        {/* Persistent GPU buffer for active tethers (zero allocation on hover) */}
        <lineSegments frustumCulled={false}>
          <bufferGeometry ref={activeLinesGeom}>
            <bufferAttribute attach="attributes-position" args={[activeBuffer, 3]} />
          </bufferGeometry>
          <lineBasicMaterial ref={activeLinesMat} color={accent} transparent opacity={0} />
        </lineSegments>

        <mesh ref={pulseRing} visible={false}>
          <ringGeometry args={[0.11, 0.145, 28]} />
          <meshBasicMaterial ref={pulseMat} color={accent} transparent opacity={0} side={THREE.DoubleSide} />
        </mesh>

        {points.map((point, i) => (
          <mesh
            key={items[i] ?? i}
            ref={el => {
              nodeRefs.current[i] = el;
            }}
            geometry={sharedSphere}
            position={point}
            onPointerOver={e => {
              e.stopPropagation();
              gl.domElement.style.cursor = "pointer";
              hoverCb.current?.(i);
            }}
            onPointerOut={e => {
              e.stopPropagation();
              gl.domElement.style.cursor = "grab";
              hoverCb.current?.(-1);
            }}
            onClick={e => {
              e.stopPropagation();
              selectCb.current?.(i);
            }}
          >
            <meshStandardMaterial
              ref={el => {
                nodeMats.current[i] = el;
              }}
              color={light ? "#3e4c63" : "#d9e2f2"}
              emissive={accent}
              emissiveIntensity={0.35}
              roughness={0.25}
              metalness={0.2}
              transparent
              opacity={1}
            />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

export default function SkillsScene(props: SkillsSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 5.7], fov: 44 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      fallback={<div className="skills-orb-placeholder" />}
      aria-hidden="true"
    >
      <ambientLight intensity={1.7} />
      <directionalLight position={[4, 5, 4]} intensity={2.8} />
      <pointLight position={[-4, -3, 2]} intensity={1.4} color={props.light ? "#c52b3b" : "#ffa347"} />
      <Suspense fallback={null}>
        <Constellation {...props} />
        <OrbitControls enableZoom={false} enablePan={false} enableDamping dampingFactor={0.07} rotateSpeed={0.68} />
      </Suspense>
    </Canvas>
  );
}
