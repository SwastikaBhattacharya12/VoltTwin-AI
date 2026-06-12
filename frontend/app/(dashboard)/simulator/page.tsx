'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sliders,
  CheckCircle,
  XCircle,
  TrendingDown,
  Battery,
  Zap,
  Activity,
  BarChart3,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import ScenarioForm from '@/components/simulator/ScenarioForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useBattery } from '@/hooks/useBattery';
import { runSimulation } from '@/lib/api';
import { mockSimulationResult } from '@/lib/mock-data';
import { getHealthColor, cn } from '@/lib/utils';
import type { SimulationRequest, SimulationResult } from '@/types';
import { toast } from '@/components/ui/toaster';

const scenarioLabels: Record<string, { label: string; icon: string }> = {
  fast_charge: { label: 'Fast Charge', icon: '⚡' },
  heat_stress: { label: 'Heat Stress', icon: '🌡️' },
  deep_discharge: { label: 'Deep Discharge', icon: '🔋' },
  normal_use: { label: 'Normal Use', icon: '✅' },
};

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string | number;
}

function SimTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass border border-border rounded-lg p-3 shadow-card text-sm">
      <p className="text-gray-400 text-xs mb-1">Day {label}</p>
      <p className="text-white font-semibold">{payload[0].value.toFixed(2)}% SOH</p>
    </div>
  );
}

export default function SimulatorPage() {
  const { batteries } = useBattery();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<SimulationRequest | null>(null);
  const [progress, setProgress] = useState(0);

  const handleSubmit = async (data: SimulationRequest) => {
    setLoading(true);
    setProgress(0);
    setSubmittedRequest(data);

    // Animate progress
    const progressInterval = setInterval(() => {
      setProgress((p) => Math.min(p + Math.random() * 15, 90));
    }, 200);

    try {
      const simResult = await runSimulation(data);
      setResult(simResult);
      toast({ title: 'Simulation complete!', description: 'View results on the right.', variant: 'success' });
    } catch {
      // Demo fallback
      await new Promise((res) => setTimeout(res, 1500));
      setResult({
        ...mockSimulationResult,
        battery_id: data.battery_id,
        scenario_type: data.scenario_type,
        duration_days: data.duration_days,
        soh_trajectory: Array.from({ length: data.duration_days }, (_, i) => ({
          day: i,
          soh: 92.3 - i * (data.depth_of_discharge / 100) * (data.charge_rate_c * 0.15) - Math.random() * 0.1,
        })),
      } as SimulationResult);
      toast({ title: 'Demo simulation complete', description: 'Showing simulated results.' });
    } finally {
      clearInterval(progressInterval);
      setProgress(100);
      setLoading(false);
    }
  };

  const finalSohColor = result ? getHealthColor(result.final_soh) : '#00D68F';
  const scenario = submittedRequest ? scenarioLabels[submittedRequest.scenario_type] : null;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2 rounded-lg bg-primary/10">
            <Sliders className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white">Scenario Simulator</h1>
        </div>
        <p className="text-gray-400 text-sm ml-12">
          Model battery degradation under different usage scenarios using AI-powered simulation.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Left: Form */}
        <div className="xl:col-span-2">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-sm flex items-center gap-2">
                <Sliders className="w-4 h-4 text-primary" />
                Simulation Parameters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScenarioForm
                batteries={batteries}
                onSubmit={handleSubmit}
                loading={loading}
              />

              {/* Progress bar while loading */}
              <AnimatePresence>
                {loading && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 space-y-2"
                  >
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Running simulation...</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5" />
                    <p className="text-xs text-gray-500">
                      AI model processing degradation trajectory...
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </div>

        {/* Right: Results */}
        <div className="xl:col-span-3">
          <AnimatePresence mode="wait">
            {!result ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center py-20 glass rounded-xl border border-border text-center"
              >
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <BarChart3 className="w-10 h-10 text-primary/40" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">No simulation yet</h3>
                <p className="text-gray-500 text-sm max-w-sm">
                  Configure a scenario on the left and click &ldquo;Run Simulation&rdquo; to see degradation predictions.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="results"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
                className="space-y-4"
              >
                {/* Scenario Header */}
                <div className="glass rounded-xl border border-border p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{scenario?.icon}</span>
                    <div>
                      <h3 className="font-semibold text-white">{scenario?.label} Results</h3>
                      <p className="text-xs text-gray-400">
                        {submittedRequest?.duration_days}-day simulation •{' '}
                        {submittedRequest?.temperature_c}°C • {submittedRequest?.charge_rate_c}C rate
                      </p>
                    </div>
                  </div>
                  <span
                    className="text-3xl font-bold"
                    style={{ color: finalSohColor }}
                  >
                    {result.final_soh.toFixed(1)}%
                    <span className="text-xs text-gray-400 font-normal ml-1">final SOH</span>
                  </span>
                </div>

                {/* Summary Metrics */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="glass rounded-xl border border-border p-4 text-center">
                    <TrendingDown className="w-5 h-5 text-red-400 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-red-400">
                      -{result.degradation_pct.toFixed(1)}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">SOH Degradation</p>
                  </div>
                  <div className="glass rounded-xl border border-border p-4 text-center">
                    <Battery className="w-5 h-5 text-yellow-400 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-yellow-400">
                      -{result.estimated_range_loss_pct.toFixed(1)}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Range Loss</p>
                  </div>
                  <div className="glass rounded-xl border border-border p-4 text-center">
                    <Activity className="w-5 h-5 text-primary mx-auto mb-2" />
                    <p className="text-2xl font-bold" style={{ color: finalSohColor }}>
                      {result.final_soh.toFixed(1)}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Final SOH</p>
                  </div>
                </div>

                {/* SOH Trajectory Chart */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-secondary" />
                      SOH Trajectory Over Simulation
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart
                        data={result.soh_trajectory}
                        margin={{ top: 5, right: 20, left: -10, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E1E2E" vertical={false} />
                        <XAxis
                          dataKey="day"
                          tick={{ fill: '#6B7280', fontSize: 10 }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `D${v}`}
                          interval={Math.floor(result.soh_trajectory.length / 6)}
                        />
                        <YAxis
                          domain={['auto', 'auto']}
                          tick={{ fill: '#6B7280', fontSize: 10 }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `${v.toFixed(0)}%`}
                        />
                        <Tooltip content={<SimTooltip />} />
                        <ReferenceLine
                          y={80}
                          stroke="#F59E0B"
                          strokeDasharray="4 4"
                          strokeOpacity={0.6}
                          label={{ value: '80%', fill: '#F59E0B', fontSize: 10 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="soh"
                          stroke="#00B4D8"
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{ r: 4, fill: '#00B4D8' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Recommendations */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary" />
                      AI Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {result.recommendations.map((rec, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className={cn(
                          'flex items-start gap-3 p-3 rounded-lg border',
                          rec.positive
                            ? 'bg-primary/5 border-primary/20'
                            : 'bg-red-500/5 border-red-500/20'
                        )}
                      >
                        {rec.positive ? (
                          <CheckCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        )}
                        <p className="text-sm text-gray-300">{rec.text}</p>
                      </motion.div>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
