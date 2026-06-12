'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { format } from 'date-fns';
import type { Telemetry } from '@/types';

interface SOCChartProps {
  telemetry: Telemetry[];
  height?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: { timestamp: string } }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const ts = item.payload.timestamp;
  const formatted = ts ? format(new Date(ts), 'MMM d, HH:mm') : '';

  return (
    <div className="glass border border-border rounded-lg p-3 shadow-card text-sm">
      <p className="text-gray-400 text-xs mb-1">{formatted}</p>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-primary" />
        <span className="text-white font-semibold">{item.value.toFixed(1)}%</span>
        <span className="text-gray-500 text-xs">SOC</span>
      </div>
    </div>
  );
}

export default function SOCChart({ telemetry, height = 200 }: SOCChartProps) {
  const chartData = telemetry.map((t) => ({
    time: format(new Date(t.timestamp), 'HH:mm'),
    timestamp: t.timestamp,
    soc: t.soc,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="socGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#00D68F" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#00D68F" stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid strokeDasharray="3 3" stroke="#1E1E2E" vertical={false} />
        <XAxis
          dataKey="time"
          tick={{ fill: '#6B7280', fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          interval={5}
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fill: '#6B7280', fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}%`}
        />
        <Tooltip content={<CustomTooltip />} />

        {/* Low battery threshold */}
        <ReferenceLine
          y={20}
          stroke="#EF4444"
          strokeDasharray="4 4"
          strokeOpacity={0.7}
          label={{ value: 'Low', fill: '#EF4444', fontSize: 10, position: 'insideRight' }}
        />

        <Area
          type="monotone"
          dataKey="soc"
          stroke="#00D68F"
          strokeWidth={2}
          fill="url(#socGradient)"
          dot={false}
          activeDot={{ r: 4, fill: '#00D68F', stroke: '#0A0A0F', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
