"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Sparkles } from "@react-three/drei";
import { useRef } from "react";
import type { Mesh } from "three";
import { museumArtifacts } from "./artifacts";

const featuredArtifact = museumArtifacts[0];

function Artifact() {
  const mesh = useRef<Mesh>(null);

  useFrame((state, delta) => {
    if (mesh.current) {
      mesh.current.rotation.y += delta * 0.22;
      mesh.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.12;
    }
  });

  return (
    <Float speed={1.2} rotationIntensity={0.25} floatIntensity={0.7}>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color="#9bd8d0" metalness={0.72} roughness={0.22} wireframe />
      </mesh>
    </Float>
  );
}

export default function MuseumSceneCanvas() {
  return (
    <div className="panel relative aspect-[4/3] overflow-hidden">
      <div className="absolute left-5 top-5 z-10">
        <p className="eyebrow">Artefact nº {featuredArtifact.id}</p>
        <p className="mt-1 text-sm text-slate-300">{featuredArtifact.title}</p>
      </div>
      <Canvas camera={{ position: [0, 0, 4.3], fov: 45 }} dpr={[1, 1.5]}>
        <color attach="background" args={["#101827"]} />
        <ambientLight intensity={1.1} />
        <pointLight position={[3, 3, 3]} intensity={35} color="#b4fff0" />
        <pointLight position={[-3, -2, 1]} intensity={18} color="#8baaff" />
        <Artifact />
        <Sparkles count={65} scale={5} size={2} speed={0.25} color="#b8fff0" />
        <OrbitControls enablePan={false} minDistance={3.5} maxDistance={6} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-4 left-5 text-xs text-slate-400">Glisser pour observer l&apos;artefact</div>
    </div>
  );
}
