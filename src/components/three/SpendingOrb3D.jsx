import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { formatMoney, computeDashboardMetrics } from '../../utils/finance';
import AnimatedNumber from '../common/AnimatedNumber';
import { Orbit, Sparkles as SparklesIcon } from 'lucide-react';

function FinancialOrbMesh({ utilization, periodPulse, theme }) {
  const outerGroup = useRef();
  const coreRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const coinsGroupRef = useRef();
  const pulseRef = useRef(0);

  // Trigger burst rotation whenever period changes
  useMemo(() => {
    pulseRef.current = 1.0;
  }, [periodPulse]);

  const statusColors = useMemo(() => {
    if (utilization >= 100) {
      return { core: '#FB7185', emissive: '#E11D48', ring: '#F4D58D', aura: '#FB7185' };
    }
    if (utilization >= 75) {
      return { core: '#D6AD60', emissive: '#B45309', ring: '#F4D58D', aura: '#D6AD60' };
    }
    return {
      core: theme === 'dark' ? '#A855F7' : '#7029D9',
      emissive: '#7029D9',
      ring: '#D6AD60',
      aura: '#A855F7',
    };
  }, [utilization, theme]);

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.getElapsedTime();
    pulseRef.current = Math.max(0, pulseRef.current - delta * 1.4);
    const boost = 1 + pulseRef.current * 3.2;

    if (outerGroup.current) {
      // Smoothly react to mouse movement
      outerGroup.current.rotation.y = THREE.MathUtils.lerp(outerGroup.current.rotation.y, pointer.x * 0.65, 0.08);
      outerGroup.current.rotation.x = THREE.MathUtils.lerp(outerGroup.current.rotation.x, -pointer.y * 0.45, 0.08);
    }

    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.45 * boost;
      coreRef.current.rotation.x += delta * 0.2 * boost;
      const scalePulse = 1 + Math.sin(t * 2.2) * 0.035 + pulseRef.current * 0.1;
      coreRef.current.scale.setScalar(scalePulse);
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.5 * boost;
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.6) * 0.15;
    }

    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.35 * boost;
      ring2Ref.current.rotation.y = Math.PI / 4 + Math.cos(t * 0.5) * 0.2;
    }

    if (coinsGroupRef.current) {
      coinsGroupRef.current.rotation.y += delta * 0.6 * boost;
    }
  });

  const coinAngles = [0, (Math.PI * 2) / 5, (Math.PI * 4) / 5, (Math.PI * 6) / 5, (Math.PI * 8) / 5];

  return (
    <group ref={outerGroup}>
      <ambientLight intensity={0.65} />
      <pointLight position={[4, 4, 4]} intensity={2.4} color="#F4D58D" />
      <pointLight position={[-4, -3, 3]} intensity={2.2} color={statusColors.aura} />

      {/* Central faceted energy core */}
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial
          color={statusColors.core}
          emissive={statusColors.emissive}
          emissiveIntensity={0.75}
          metalness={0.55}
          roughness={0.22}
          wireframe={false}
        />
      </mesh>

      {/* Wireframe halo shell */}
      <mesh rotation={[0.4, 0.4, 0]}>
        <icosahedronGeometry args={[1.22, 1]} />
        <meshStandardMaterial
          color="#F4D58D"
          emissive="#D6AD60"
          emissiveIntensity={0.4}
          wireframe
          transparent
          opacity={0.45}
        />
      </mesh>

      {/* Gyroscope Ring 1 (Gold) */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.65, 0.035, 16, 96]} />
        <meshStandardMaterial
          color={statusColors.ring}
          metalness={0.92}
          roughness={0.14}
          emissive="#D6AD60"
          emissiveIntensity={0.25}
        />
      </mesh>

      {/* Gyroscope Ring 2 (Electric Violet) */}
      <mesh ref={ring2Ref}>
        <torusGeometry args={[1.95, 0.025, 16, 96]} />
        <meshStandardMaterial
          color={statusColors.core}
          metalness={0.85}
          roughness={0.2}
          emissive={statusColors.emissive}
          emissiveIntensity={0.55}
        />
      </mesh>

      {/* Orbiting Metallic Gold Coins */}
      <group ref={coinsGroupRef}>
        {coinAngles.map((angle, i) => {
          const r = 1.95;
          return (
            <group
              key={i}
              position={[Math.cos(angle) * r, Math.sin(angle * 2) * 0.25, Math.sin(angle) * r]}
              rotation={[Math.PI / 2, angle, 0]}
            >
              <mesh>
                <cylinderGeometry args={[0.17, 0.17, 0.04, 24]} />
                <meshStandardMaterial color="#F4D58D" metalness={0.95} roughness={0.14} emissive="#D6AD60" emissiveIntensity={0.2} />
              </mesh>
            </group>
          );
        })}
      </group>

      <Sparkles count={48} scale={5} size={1.8} speed={0.45} color={statusColors.ring} opacity={0.75} />
    </group>
  );
}

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
];

export default function SpendingOrb3D({ workspace, currency, theme, externalRange }) {
  const [localPeriod, setLocalPeriod] = useState(
    ['today', 'week', 'month', 'year'].includes(externalRange) ? externalRange : 'month'
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(workspace, localPeriod),
    [workspace, localPeriod]
  );

  const utilPct = Math.min(140, Math.max(0, metrics.budgetUtilization));
  const statusLabel =
    utilPct >= 100 ? 'Limit Exceeded' : utilPct >= 75 ? 'High Velocity' : 'Healthy Pace';

  return (
    <div className="glass-panel-gold relative flex flex-col justify-between overflow-hidden rounded-3xl p-5 shadow-glass-dark">
      {/* Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Orbit className="h-4 w-4 text-[#D6AD60]" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6AD60]">
              3D Spending Orb
            </span>
          </div>
          <h3 className="mt-1 font-display text-lg font-bold">Interactive Financial Sphere</h3>
        </div>

        <div className="flex flex-wrap gap-1 rounded-full border border-purple-500/20 bg-black/20 p-1 backdrop-blur-md dark:bg-black/35">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setLocalPeriod(p.key)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                localPeriod === p.key
                  ? 'bg-gradient-to-r from-[#7029D9] to-[#D6AD60] text-white shadow-sm'
                  : 'text-[var(--sx-muted)] hover:text-[var(--sx-text)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Real Three.js 3D Canvas */}
      <div className="relative my-2 h-64 w-full sm:h-72">
        <Canvas camera={{ position: [0, 0, 5.2], fov: 44 }} dpr={[1, 1.75]}>
          <FinancialOrbMesh
            utilization={metrics.budgetUtilization}
            periodPulse={`${localPeriod}-${metrics.totalExpenses}`}
            theme={theme}
          />
        </Canvas>

        {/* Floating Spend Pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
          <div className="flex items-center gap-3 rounded-full border border-[#D6AD60]/35 bg-[#08070D]/75 px-4 py-1.5 text-xs text-white backdrop-blur-md">
            <SparklesIcon className="h-3.5 w-3.5 text-[#F4D58D]" />
            <span className="text-[#A5A0B2]">Move cursor to interact</span>
            <span className="h-3 w-px bg-white/15" />
            <span
              className={`font-semibold ${
                utilPct >= 100 ? 'text-rose-400' : utilPct >= 75 ? 'text-[#F4D58D]' : 'text-emerald-400'
              }`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Live Telemetry Footer */}
      <div className="relative z-10 grid grid-cols-3 gap-3 rounded-2xl border border-purple-500/15 bg-black/15 p-3.5 dark:bg-black/30">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Period Spend</p>
          <p className="mt-0.5 font-mono text-base font-bold text-[var(--sx-text)] sm:text-lg">
            <AnimatedNumber value={metrics.totalExpenses} formatter={(v) => formatMoney(v, currency)} />
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Utilization</p>
          <p className="mt-0.5 font-mono text-base font-bold text-[#F4D58D] sm:text-lg">
            <AnimatedNumber value={metrics.budgetUtilization} formatter={(v) => `${v.toFixed(1)}%`} />
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[var(--sx-muted)]">Allowance Left</p>
          <p
            className={`mt-0.5 font-mono text-base font-bold sm:text-lg ${
              metrics.remainingBudget < 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            <AnimatedNumber value={metrics.remainingBudget} formatter={(v) => formatMoney(v, currency)} />
          </p>
        </div>
      </div>
    </div>
  );
}
