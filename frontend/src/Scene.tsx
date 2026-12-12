import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";
function Prism({ stop }: { stop: () => void }) {
  const mesh = useRef<Mesh>(null),
    frames = useRef(0),
    time = useRef(0);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    mesh.current.rotation.y += dt * 0.32;
    mesh.current.rotation.x = 0.45 + Math.sin(mesh.current.rotation.y) * 0.24;
    if (++frames.current > 20) time.current += dt;
    if (frames.current === 80) {
      if (time.current > 2.5) stop();
      frames.current = time.current = 0;
    }
  });
  return (
    <>
      <hemisphereLight intensity={1.4} color="#cee7ff" groundColor="#213349" />
      <directionalLight position={[3, 4, 2]} intensity={3} />
      <directionalLight position={[-3, 1, -1]} color="#81beff" intensity={5} />
      <mesh ref={mesh}>
        <icosahedronGeometry args={[1.22, 0]} />
        <meshPhysicalMaterial
          flatShading
          color="#a6d4ff"
          transmission={0.45}
          thickness={1.5}
          roughness={0.12}
          clearcoat={1}
          ior={1.45}
        />
      </mesh>
    </>
  );
}
export default function Scene({ stop }: { stop: () => void }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
    >
      <Prism stop={stop} />
    </Canvas>
  );
}
