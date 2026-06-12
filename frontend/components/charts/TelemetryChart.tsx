'use client';

import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import type { Telemetry } from '@/types';

interface TelemetryChartProps {
  telemetry: Telemetry[];
  height?: number;
}

interface MetricConfig {
  key: keyof Telemetry;
  label: string;
  unit: string;
  color: string;
  domain: [number | 'auto', number | 'auto'];
  formatter: (v: number) => string;
}

const metrics: MetricConfig[] = [
  {
    key: 'voltage',
    label: 'Voltage',
    unit: 'V',
    color: '#00D68F',
    domain: ['auto', 'auto'],
    formatter: (v) => `${v.toFixed(1)}V`,
  },
  {
    key: 'current',
    label: 'Current',
    unit: 'A',
    color: '#00B4D8',
    domain: ['auto', 'auto'],
    formatter: (v) => `${v.toFixed(1)}A`,
  },
  {
    key: 'temperature',
    label: 'Temperature',
    unit: '°C',
    color: '#F97316',
    domain: [0, 60],
    formatter: (v) => `${v.toFixed(1)}°C`,
  },
  {
    key: 'soc',
    label: 'SOC',
    unit: '%',
    color: '#A78BFA',
    domain: [0, 100],
    formatter: (v) => `${v.toFixed(1)}%`,
  },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: { timestamp: string } }>;
  label?: string;
  metric: MetricConfig;
}

function CustomTooltip({ active, payload, metric }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const ts = item.payload.timestamp;
  const formatted = ts ? format(new Date(ts), 'MMM d, HH:mm') : '';

  return (
    <div className="glass border border-border rounded-lg p-3 shadow-card text-sm">
      <p className="text-gray-400 text-xs mb-1">{formatted}</p>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full" style={{ background: metric.color }} />
        <span className="text-white font-semibold">
          {metric.formatter(item.value)}
        </span>
      </div>
    </div>
  );
}

export default function TelemetryChart({ telemetry, height = 250 }: TelemetryChartProps) {
  const [activeMetric, setActiveMetric] = useState<string>('voltage');

  const metric = metrics.find((m) => m.key === activeMetric) || metrics[0];

  const chartData = telemetry.slice(-24).map((t) => ({
    time: format(new Date(t.timestamp), 'HH:mm'),
    timestamp: t.timestamp,
    value: t[metric.key] as number,
  }));

  return (
    <div>
      <Tabs value={activeMetric} onValueChange={setActiveMetric}>
        <TabsList className="mb-4 flex-wrap gap-1">
          {metrics.map((m) => (
            <TabsTrigger key={m.key} value={m.key} className="text-xs">
              {m.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {metrics.map((m) => (
          <TabsContent key={m.key} value={m.key}>
            <ResponsiveContainer width="100%" height={height}>
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id={`telemetry-grad-${m.key}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={m.color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={m.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E1E2E" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fill: '#6B7280', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  interval={3}
                />
                <YAxis
                  domain={m.domain}
                  tick={{ fill: '#6B7280', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v.toFixed(0)}${m.unit}`}
                />
                <Tooltip content={<CustomTooltip metric={m} />} />
                <Line
                  type="monotoneX"
                  dataKey="value"
                  stroke={m.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: m.color,
                    stroke: '#0A0A0F',
                    strokeWidth: 2,
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
