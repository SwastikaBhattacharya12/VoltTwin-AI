'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { getHealthColor, getHealthLabel } from '@/lib/utils';

interface HealthGaugeProps {
  score: number;
  size?: number;
  showLabel?: boolean;
  animated?: boolean;
}

export default function HealthGauge({
  score,
  size = 200,
  showLabel = true,
  animated = true,
}: HealthGaugeProps) {
  const [displayScore, setDisplayScore] = useState(animated ? 0 : score);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (!animated) {
      setDisplayScore(score);
      return;
    }

    let start = 0;
    const duration = 1400;
    const startTime = performance.now();

    const step = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * score * 10) / 10);

      if (progress < 1) {
        animRef.current = requestAnimationFrame(step);
      }
    };

    animRef.current = requestAnimationFrame(step);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [score, animated]);

  const center = size / 2;
  const strokeWidth = size * 0.065;
  const radius = (size - strokeWidth * 2) / 2 - 4;
  const circumference = 2 * Math.PI * radius;

  // Arc spans 240 degrees (from 150° to 390°)
  const arcAngle = 240;
  const arcLength = (arcAngle / 360) * circumference;
  const gapLength = circumference - arcLength;

  // Progress along arc
  const progress = (displayScore / 100) * arcLength;
  const strokeDashoffset = arcLength - progress + gapLength;

  const color = getHealthColor(score);
  const label = getHealthLabel(score);

  // Calculate gradient stops based on score
  const getGradientColor = () => {
    if (score >= 80) return { from: '#00D68F', to: '#00FF87' };
    if (score >= 60) return { from: '#F59E0B', to: '#FCD34D' };
    return { from: '#EF4444', to: '#F87171' };
  };

  const gradient = getGradientColor();

  return (
    <div className="relative flex flex-col items-center" style={{ width: size }}>
      <svg
        width={size}
        height={size * 0.85}
        viewBox={`0 0 ${size} ${size * 0.85}`}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={`gauge-gradient-${size}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={gradient.from} stopOpacity="0.8" />
            <stop offset="100%" stopColor={gradient.to} />
          </linearGradient>
          <filter id="gauge-glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#1E1E2E"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${gapLength}`}
          strokeDashoffset={-gapLength / 2}
          strokeLinecap="round"
          transform={`rotate(150, ${center}, ${center})`}
        />

        {/* Colored progress arc */}
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#gauge-gradient-${size})`}
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${gapLength}`}
          strokeLinecap="round"
          transform={`rotate(150, ${center}, ${center})`}
          filter="url(#gauge-glow)"
          initial={{ strokeDashoffset: arcLength + gapLength / 2 }}
          animate={{ strokeDashoffset: arcLength - progress + gapLength / 2 }}
          transition={{ duration: 1.4, ease: [0.25, 0.46, 0.45, 0.94] }}
        />

        {/* Center text */}
        <text
          x={center}
          y={center - size * 0.04}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          fontSize={size * 0.18}
          fontWeight="700"
          fontFamily="Inter, sans-serif"
          style={{ filter: `drop-shadow(0 0 8px ${color}60)` }}
        >
          {Math.round(displayScore)}
        </text>
        <text
          x={center}
          y={center + size * 0.1}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#9CA3AF"
          fontSize={size * 0.065}
          fontWeight="500"
          fontFamily="Inter, sans-serif"
        >
          Health Score
        </text>

        {/* Min/Max labels */}
        <text
          x={center - radius * 0.85}
          y={center + radius * 0.7}
          textAnchor="middle"
          fill="#4B5563"
          fontSize={size * 0.055}
          fontFamily="Inter, sans-serif"
        >
          0
        </text>
        <text
          x={center + radius * 0.85}
          y={center + radius * 0.7}
          textAnchor="middle"
          fill="#4B5563"
          fontSize={size * 0.055}
          fontFamily="Inter, sans-serif"
        >
          100
        </text>
      </svg>

      {showLabel && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.4 }}
          className="mt-1 flex flex-col items-center gap-1"
        >
          <span
            className="text-sm font-semibold px-3 py-1 rounded-full"
            style={{
              color,
              background: `${color}18`,
              border: `1px solid ${color}30`,
            }}
          >
            {label}
          </span>
        </motion.div>
      )}
    </div>
  );
}
