'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts';
import type { Prediction } from '@/types';

interface DegradationChartProps {
  prediction: Prediction | null;
  height?: number;
  showLegend?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string; dataKey: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="glass border border-border rounded-lg p-3 shadow-card text-sm">
      <p className="text-gray-400 font-medium mb-2">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: entry.color }}
          />
          <span className="text-gray-400 capitalize">
            {entry.name === 'historicalSoh' ? 'Historical' : 'Predicted'}:
          </span>
          <span className="text-white font-semibold">
            {entry.value?.toFixed(1)}%
          </span>
        </div>
      ))}
    </div>
  );
}

export default function DegradationChart({
  prediction,
  height = 280,
  showLegend = true,
}: DegradationChartProps) {
  if (!prediction?.soh_trajectory) {
    return (
      <div
        className="flex items-center justify-center text-gray-500 text-sm"
        style={{ height }}
      >
        No prediction data available
      </div>
    );
  }

  const data = prediction.soh_trajectory.map((point) => ({
    date: point.date,
    historicalSoh: point.type === 'historical' ? point.soh : null,
    predictedSoh: point.type === 'predicted' ? point.soh : null,
    type: point.type,
  }));

  // Find today's index (last historical point)
  const todayLabel = data.find((d) => d.type === 'predicted')?.date;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
        <defs>
          <filter id="line-glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <CartesianGrid strokeDasharray="3 3" stroke="#1E1E2E" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fill: '#6B7280', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          domain={[40, 105]}
          tick={{ fill: '#6B7280', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}%`}
        />
        <Tooltip content={<CustomTooltip />} />

        {/* Warning threshold lines */}
        <ReferenceLine
          y={80}
          stroke="#F59E0B"
          strokeDasharray="4 4"
          strokeOpacity={0.6}
          label={{ value: '80% Warning', fill: '#F59E0B', fontSize: 10, position: 'insideTopRight' }}
        />
        <ReferenceLine
          y={70}
          stroke="#EF4444"
          strokeDasharray="4 4"
          strokeOpacity={0.6}
          label={{ value: '70% Critical', fill: '#EF4444', fontSize: 10, position: 'insideTopRight' }}
        />

        {/* Today reference */}
        {todayLabel && (
          <ReferenceLine
            x={todayLabel}
            stroke="#00D68F"
            strokeDasharray="4 4"
            strokeOpacity={0.7}
            label={{ value: 'Today', fill: '#00D68F', fontSize: 10, position: 'insideTopLeft' }}
          />
        )}

        {/* Historical line */}
        <Line
          type="monotone"
          dataKey="historicalSoh"
          stroke="#00D68F"
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5, fill: '#00D68F', stroke: '#0A0A0F', strokeWidth: 2 }}
          name="historicalSoh"
          connectNulls={false}
          filter="url(#line-glow)"
        />

        {/* Predicted line */}
        <Line
          type="monotone"
          dataKey="predictedSoh"
          stroke="#00B4D8"
          strokeWidth={2.5}
          strokeDasharray="6 3"
          dot={false}
          activeDot={{ r: 5, fill: '#00B4D8', stroke: '#0A0A0F', strokeWidth: 2 }}
          name="predictedSoh"
          connectNulls={false}
        />

        {showLegend && (
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => (
              <span style={{ color: '#9CA3AF', fontSize: 11 }}>
                {value === 'historicalSoh' ? 'Historical SOH' : 'Predicted SOH'}
              </span>
            )}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}
