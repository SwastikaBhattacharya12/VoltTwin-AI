'use client';

import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: number | string;
  unit?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  color?: 'green' | 'cyan' | 'yellow' | 'red';
  animate?: boolean;
}

const colorMap = {
  green: {
    bg: 'bg-primary/10',
    text: 'text-primary',
    border: 'border-primary/20',
    glow: 'shadow-glow',
  },
  cyan: {
    bg: 'bg-secondary/10',
    text: 'text-secondary',
    border: 'border-secondary/20',
    glow: 'shadow-glow-cyan',
  },
  yellow: {
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-400',
    border: 'border-yellow-500/20',
    glow: 'shadow-[0_0_20px_rgba(234,179,8,0.3)]',
  },
  red: {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/20',
    glow: 'shadow-[0_0_20px_rgba(239,68,68,0.3)]',
  },
};

function AnimatedNumber({ value }: { value: number }) {
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (v) => Math.round(v * 10) / 10);

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: 1.2,
      ease: 'easeOut',
    });
    return controls.stop;
  }, [value, motionValue]);

  return <motion.span>{rounded}</motion.span>;
}

export default function StatsCard({
  title,
  value,
  unit,
  icon,
  trend = 'neutral',
  trendValue,
  color = 'green',
  animate: shouldAnimate = true,
}: StatsCardProps) {
  const colors = colorMap[color];
  const isNumeric = typeof value === 'number';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'glass rounded-xl p-5 border transition-all duration-300 card-hover',
        colors.border
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">
            {title}
          </p>
          <div className="flex items-baseline gap-1 mt-2">
            <span className={cn('text-3xl font-bold', colors.text)}>
              {isNumeric && shouldAnimate ? (
                <AnimatedNumber value={value as number} />
              ) : (
                value
              )}
            </span>
            {unit && (
              <span className="text-sm text-gray-500 ml-1">{unit}</span>
            )}
          </div>
          {trendValue && (
            <div
              className={cn(
                'flex items-center gap-1 mt-2 text-xs font-medium',
                trend === 'up' && color !== 'red' ? 'text-primary' : '',
                trend === 'down' && color === 'red' ? 'text-red-400' : '',
                trend === 'down' && color !== 'red' ? 'text-red-400' : '',
                trend === 'up' && color === 'red' ? 'text-red-400' : '',
                trend === 'neutral' ? 'text-gray-400' : ''
              )}
            >
              {trend === 'up' && <TrendingUp className="w-3 h-3" />}
              {trend === 'down' && <TrendingDown className="w-3 h-3" />}
              {trend === 'neutral' && <Minus className="w-3 h-3" />}
              <span>{trendValue}</span>
            </div>
          )}
        </div>
        <div
          className={cn(
            'flex items-center justify-center w-12 h-12 rounded-xl',
            colors.bg,
            colors.glow
          )}
        >
          <span className={colors.text}>{icon}</span>
        </div>
      </div>
    </motion.div>
  );
}
