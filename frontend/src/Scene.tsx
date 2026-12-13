import { Canvas, useFrame } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PMREMGenerator } from "three";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Mesh } from "three";
type Props = { state: string; stop: () => void };
function Prism({ stop, state }: Props) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const env = new PMREMGenerator(gl);
    const map = env.fromScene(room, 0.05);
    scene.environment = map.texture;
    room.dispose();
    env.dispose();
    return () => {
      scene.environment = null;
      map.dispose();
    };
  }, [gl, scene]);
  const mesh = useRef<Mesh>(null),
    frames = useRef(0),
    time = useRef(0);
  useFrame(({ clock, pointer }, dt) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime;
    mesh.current.rotation.y += dt * (state === "thinking" ? 2.4 : 0.32);
    mesh.current.rotation.z = pointer.x * 0.15 + Math.sin(t * 0.5) * 0.1;
    mesh.current.position.x =
      state === "error" ? Math.sin(t * 35) * 0.12 * Math.exp(-t * 3) : 0;
    mesh.current.scale.setScalar(
      1 +
        (state === "success"
          ? Math.sin(t * 8) * 0.16 * Math.exp(-t * 2)
          : 0.035 * Math.sin(t * 1.6)),
    );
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
        <icosahedronGeometry args={[1.22, 2]} />
        <meshPhysicalMaterial
          flatShading
          color="#a6d4ff"
          transmission={0.72}
          dispersion={0.12}
          thickness={1.5}
          roughness={0.12}
          clearcoat={1}
          ior={1.45}
        />
      </mesh>
    </>
  );
}
export default function Scene({ stop, state }: Props) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
    >
      <Prism state={state} stop={stop} />
    </Canvas>
  );
}
