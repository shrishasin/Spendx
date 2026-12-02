import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { SkipForward } from 'lucide-react';

function GoldenCoin({ position, scale = 1, speed = 1, phase = 0 }) {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime() * speed + phase;
    groupRef.current.rotation.y = t * 1.3;
    groupRef.current.rotation.x = Math.sin(t * 0.8) * 0.35;
    groupRef.current.position.y = position[1] + Math.sin(t * 1.1) * 0.28;
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.1, 36]} />
        <meshStandardMaterial
          color="#D6AD60"
          metalness={0.92}
          roughness={0.18}
          emissive="#7029D9"
          emissiveIntensity={0.08}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.055]}>
        <torusGeometry args={[0.42, 0.025, 16, 40]} />
        <meshStandardMaterial color="#F4D58D" metalness={0.95} roughness={0.12} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.055]}>
        <torusGeometry args={[0.42, 0.025, 16, 40]} />
        <meshStandardMaterial color="#F4D58D" metalness={0.95} roughness={0.12} />
      </mesh>
    </group>
  );
}

function IntroScene() {
  const coreRef = useRef();
  const coins = useMemo(
    () => [
      { position: [-2.8, 1.1, -1.2], scale: 0.85, speed: 1.0, phase: 0.2 },
      { position: [2.7, 1.3, -1.5], scale: 0.92, speed: 0.85, phase: 1.4 },
      { position: [-2.3, -1.2, -0.5], scale: 0.72, speed: 1.15, phase: 2.3 },
      { position: [2.4, -1.1, -0.7], scale: 0.78, speed: 0.95, phase: 3.1 },
      { position: [0.0, 1.85, -2.1], scale: 0.68, speed: 1.25, phase: 0.9 },
      { position: [0.0, -1.75, -1.9], scale: 0.65, speed: 1.05, phase: 4.0 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!coreRef.current) return;
    const t = clock.getElapsedTime();
    coreRef.current.rotation.y = t * 0.55;
    coreRef.current.rotation.z = t * 0.22;
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[4, 4, 4]} intensity={2.6} color="#F4D58D" />
      <pointLight position={[-4, -3, 3]} intensity={2.4} color="#A855F7" />
      <pointLight position={[0, 0, 5]} intensity={1.4} color="#7029D9" />

      <Float speed={1.5} rotationIntensity={0.4} floatIntensity={0.4}>
        <group ref={coreRef}>
          <mesh>
            <torusGeometry args={[1.55, 0.025, 16, 100]} />
            <meshStandardMaterial color="#D6AD60" metalness={0.9} roughness={0.15} emissive="#D6AD60" emissiveIntensity={0.35} />
          </mesh>
          <mesh rotation={[Math.PI / 3, Math.PI / 5, 0]}>
            <torusGeometry args={[1.85, 0.02, 16, 100]} />
            <meshStandardMaterial color="#A855F7" metalness={0.8} roughness={0.2} emissive="#7029D9" emissiveIntensity={0.6} />
          </mesh>
        </group>
      </Float>

      {coins.map((c, idx) => (
        <GoldenCoin key={idx} {...c} />
      ))}

      <Sparkles count={90} scale={8} size={2.2} speed={0.45} opacity={0.75} color="#A855F7" />
      <Sparkles count={45} scale={7} size={2.8} speed={0.35} opacity={0.85} color="#F4D58D" />
    </>
  );
}

const FLOATING_SYMBOLS = [
  { text: '$', x: '12%', y: '22%', delay: 0.1 },
  { text: '€', x: '84%', y: '18%', delay: 0.25 },
  { text: '£', x: '18%', y: '75%', delay: 0.4 },
  { text: '₹', x: '82%', y: '74%', delay: 0.55 },
  { text: '+28.4%', x: '22%', y: '44%', delay: 0.3 },
  { text: '99.2%', x: '76%', y: '46%', delay: 0.45 },
];

export default function StartupIntro({ onComplete }) {
  const [counter, setCounter] = useState(0);
  const [phase, setPhase] = useState('forming'); // forming -> tagline -> exit

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1900);
      const eased = 1 - Math.pow(1 - p, 3);
      setCounter(Math.round(eased * 148920));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const t1 = setTimeout(() => setPhase('tagline'), 1100);
    const t2 = setTimeout(() => setPhase('exit'), 2700);
    const t3 = setTimeout(() => onComplete(), 3250);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'exit' ? 0 : 1 }}
        transition={{ duration: 0.55, ease: 'easeInOut' }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#08070D] text-white"
      >
        {/* Ambient radial glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(112, 41, 217, 0.28) 0%, rgba(22, 13, 41, 0.42) 38%, #08070D 78%)',
          }}
        />

        {/* 3D Canvas */}
        <div className="absolute inset-0">
          <Canvas camera={{ position: [0, 0, 5.5], fov: 48 }} dpr={[1, 1.75]}>
            <IntroScene />
          </Canvas>
        </div>

        {/* Floating financial symbols */}
        {FLOATING_SYMBOLS.map((sym, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 18, scale: 0.85 }}
            animate={{ opacity: [0, 0.72, 0.35], y: [-8, -22, -32], scale: 1 }}
            transition={{ duration: 2.6, delay: sym.delay, ease: 'easeOut' }}
            style={{ left: sym.x, top: sym.y }}
            className="pointer-events-none absolute font-mono text-sm font-semibold tracking-wider text-[#F4D58D]/75 sm:text-base"
          >
            {sym.text}
          </motion.div>
        ))}

        {/* Skip Intro Button */}
        <button
          onClick={onComplete}
          className="absolute right-5 top-5 z-20 flex items-center gap-2 rounded-full border border-[#D6AD60]/35 bg-[#160D29]/75 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[#F4D58D] backdrop-blur-md transition hover:border-[#F4D58D] hover:bg-[#7029D9]/40"
        >
          <span>Skip Intro</span>
          <SkipForward className="h-3.5 w-3.5" />
        </button>

        {/* Center Logo & Animated Counter */}
        <div className="relative z-10 flex flex-col items-center px-6 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border border-[#D6AD60]/50 bg-gradient-to-br from-[#160D29] via-[#7029D9]/50 to-[#08070D] shadow-[0_0_55px_rgba(168,85,247,0.55)]"
          >
            <span className="gold-gradient-text font-display text-3xl font-bold tracking-tight">SX</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, letterSpacing: '0.35em', y: 14 }}
            animate={{ opacity: 1, letterSpacing: '0.06em', y: 0 }}
            transition={{ duration: 0.85, delay: 0.25 }}
            className="font-display text-5xl font-bold tracking-wide sm:text-6xl"
          >
            <span className="text-white">Spend</span>
            <span className="gold-gradient-text">X</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: phase === 'tagline' || phase === 'exit' ? 1 : 0, y: phase === 'tagline' || phase === 'exit' ? 0 : 10 }}
            transition={{ duration: 0.55 }}
            className="mt-3 text-sm font-medium tracking-[0.22em] uppercase text-[#F4D58D]/90 sm:text-base"
          >
            Track Smarter. Spend Better.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-7 flex items-center gap-3 rounded-full border border-white/10 bg-[#160D29]/70 px-5 py-2 backdrop-blur-md"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#34D399]" />
            <span className="text-xs uppercase tracking-wider text-[#A5A0B2]">Vault Liquidity</span>
            <span className="font-mono text-sm font-semibold text-[#F4D58D] tabular-nums">
              ${counter.toLocaleString()}
            </span>
          </motion.div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
