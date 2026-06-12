'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Battery, Zap, RotateCcw, Thermometer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn, getHealthColor, getHealthLabel } from '@/lib/utils';
import type { Battery as BatteryType } from '@/types';

interface BatteryCardProps {
  battery: BatteryType;
}

const statusConfig = {
  charging: { label: 'Charging', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  discharging: { label: 'Discharging', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  idle: { label: 'Idle', color: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
  critical: { label: 'Critical', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  offline: { label: 'Offline', color: 'bg-gray-600/20 text-gray-500 border-gray-600/30' },
};

function CircularHealthGauge({ score }: { score: number }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const color = getHealthColor(score);

  return (
    <div className="relative flex items-center justify-center w-20 h-20">
      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
        {/* Background track */}
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#1E1E2E"
          strokeWidth="6"
        />
        {/* Progress arc */}
        <motion.circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }}
          style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold" style={{ color }}>
          {Math.round(score)}
        </span>
        <span className="text-[9px] text-gray-500 font-medium">SOH%</span>
      </div>
    </div>
  );
}

export default function BatteryCard({ battery }: BatteryCardProps) {
  const router = useRouter();
  const healthColor = getHealthColor(battery.health_score);
  const healthLabel = getHealthLabel(battery.health_score);
  const status = statusConfig[battery.status] || statusConfig.idle;

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
      onClick={() => router.push(`/batteries/${battery.id}`)}
      className={cn(
        'glass rounded-xl p-5 border border-border cursor-pointer transition-all duration-300',
        'hover:border-primary/40 hover:shadow-glow'
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-white text-sm">
            {battery.vehicle?.make} {battery.vehicle?.model}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {battery.vehicle?.year} • {battery.nominal_capacity_kwh} kWh
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={battery.chemistry as 'NMC' | 'LFP' | 'NCA'} className="text-xs">
            {battery.chemistry}
          </Badge>
          <span
            className={cn(
              'text-[10px] font-medium px-2 py-0.5 rounded-full border',
              status.color
            )}
          >
            {status.label}
          </span>
        </div>
      </div>

      {/* Health gauge + metrics */}
      <div className="flex items-center gap-4 mb-4">
        <CircularHealthGauge score={battery.health_score} />
        <div className="flex-1 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-gray-400">Health</span>
            <span style={{ color: healthColor }} className="font-medium">
              {healthLabel}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-400">SOC</span>
            <span className="text-white font-medium">{battery.soc.toFixed(1)}%</span>
          </div>
          <Progress
            value={battery.soc}
            className="h-1.5"
            indicatorClassName={
              battery.soc < 20
                ? 'bg-red-500'
                : battery.soc < 50
                ? 'bg-yellow-500'
                : undefined
            }
          />
        </div>
      </div>

      {/* Footer metrics */}
      <div className="flex items-center justify-between pt-3 border-t border-border/50">
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <RotateCcw className="w-3 h-3" />
          <span>{battery.cycle_count} cycles</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <Battery className="w-3 h-3" />
          <span>{battery.soh.toFixed(1)}% SOH</span>
        </div>
        <div
          className="flex items-center gap-1 text-xs font-medium"
          style={{ color: healthColor }}
        >
          <Zap className="w-3 h-3" />
          <span>View Twin</span>
        </div>
      </div>
    </motion.div>
  );
}
