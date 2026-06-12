'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  RefreshCw,
  Zap,
  Thermometer,
  Activity,
  Battery,
  Clock,
  RotateCcw,
  TrendingDown,
  Lightbulb,
  CheckCircle,
  AlertTriangle,
  Gauge,
} from 'lucide-react';
import HealthGauge from '@/components/charts/HealthGauge';
import DegradationChart from '@/components/charts/DegradationChart';
import TelemetryChart from '@/components/charts/TelemetryChart';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { getBatteryDetail, getTelemetry, getLatestPrediction, simulateTelemetry, runPrediction } from '@/lib/api';
import { mockBatteries, mockTelemetry, mockPrediction } from '@/lib/mock-data';
import { getHealthColor, cn, formatRelativeTime } from '@/lib/utils';
import { toast } from '@/components/ui/toaster';
import type { BatteryDetail, Telemetry, Prediction } from '@/types';

const statusConfig: Record<string, string> = {
  charging: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  discharging: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  idle: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  critical: 'bg-red-500/20 text-red-400 border-red-500/30',
  offline: 'bg-gray-600/20 text-gray-500 border-gray-600/30',
};

function MetricCard({
  label,
  value,
  unit,
  icon,
  color = '#00D68F',
  subtitle,
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  color?: string;
  subtitle?: string;
}) {
  return (
    <div className="glass rounded-xl p-4 border border-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-gray-500 uppercase tracking-wide">{label}</span>
        <span style={{ color }} className="opacity-80">{icon}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-xl font-bold text-white">{value}</span>
        {unit && <span className="text-xs text-gray-500">{unit}</span>}
      </div>
      {subtitle && <p className="text-xs text-gray-600 mt-1">{subtitle}</p>}
    </div>
  );
}

export default function BatteryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [battery, setBattery] = useState<BatteryDetail | null>(null);
  const [telemetry, setTelemetry] = useState<Telemetry[]>([]);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [bat, tel, pred] = await Promise.all([
        getBatteryDetail(id),
        getTelemetry(id, 48),
        getLatestPrediction(id),
      ]);
      setBattery(bat);
      setTelemetry(tel);
      setPrediction(pred);
    } catch {
      // Demo fallback
      const mockBat = mockBatteries.find((b) => b.id === id) || mockBatteries[0];
      setBattery({ ...mockBat, latest_telemetry: mockTelemetry.slice(-5) });
      setTelemetry(mockTelemetry);
      setPrediction(mockPrediction);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadData().finally(() => setLoading(false));
  }, [loadData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await simulateTelemetry(id);
      await runPrediction(id);
      await loadData();
      toast({ title: 'Updated!', description: 'Telemetry and prediction refreshed.', variant: 'success' });
    } catch {
      await loadData();
      toast({ title: 'Demo refresh', description: 'Data refreshed from demo dataset.' });
    } finally {
      setRefreshing(false);
    }
  };

  const healthColor = battery ? getHealthColor(battery.health_score) : '#00D68F';
  const latestTel = telemetry.length > 0 ? telemetry[telemetry.length - 1] : null;

  const aiInsights = prediction
    ? [
        {
          icon: <TrendingDown className="w-5 h-5" />,
          title: 'SOH Forecast',
          description: `Expected SOH of ${prediction.predicted_soh_30d.toFixed(1)}% in 30 days, ${prediction.predicted_soh_90d.toFixed(1)}% in 90 days based on current usage patterns.`,
          color: 'text-secondary',
          bg: 'bg-secondary/10',
          border: 'border-secondary/20',
        },
        {
          icon: <Clock className="w-5 h-5" />,
          title: 'Remaining Useful Life',
          description: `Battery is estimated to remain useful for ${prediction.rul_days} days (${Math.round(prediction.rul_days / 365 * 10) / 10} years) before requiring replacement.`,
          color: 'text-primary',
          bg: 'bg-primary/10',
          border: 'border-primary/20',
        },
        {
          icon: prediction.confidence > 90 ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />,
          title: 'Prediction Confidence',
          description: `AI model confidence: ${prediction.confidence.toFixed(1)}%. Model version ${prediction.model_version}. ${prediction.confidence > 90 ? 'High confidence prediction.' : 'Collect more data to improve accuracy.'}`,
          color: prediction.confidence > 90 ? 'text-primary' : 'text-yellow-400',
          bg: prediction.confidence > 90 ? 'bg-primary/10' : 'bg-yellow-500/10',
          border: prediction.confidence > 90 ? 'border-primary/20' : 'border-yellow-500/20',
        },
        {
          icon: <Lightbulb className="w-5 h-5" />,
          title: 'Optimization Tip',
          description:
            battery && battery.soc > 90
              ? 'Avoid keeping SOC above 90% for extended periods to reduce calendar aging.'
              : battery && battery.soc < 20
              ? 'Low state of charge detected. Charge to 20-80% range for optimal battery longevity.'
              : 'Battery is operating in the optimal 20-80% SOC range. Continue current charging habits.',
          color: 'text-purple-400',
          bg: 'bg-purple-500/10',
          border: 'border-purple-500/20',
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="space-y-6 max-w-[1600px] mx-auto">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!battery) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Battery className="w-16 h-16 text-gray-600 mb-4" />
        <h2 className="text-xl font-semibold text-white">Battery not found</h2>
        <Button variant="ghost" className="mt-4" onClick={() => router.push('/batteries')}>
          <ArrowLeft className="w-4 h-4" />
          Back to Batteries
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/batteries')}
            className="w-8 h-8"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-white">
                {battery.vehicle?.make} {battery.vehicle?.model}{' '}
                {battery.vehicle?.year}
              </h1>
              <Badge variant={battery.chemistry as 'NMC' | 'LFP' | 'NCA'}>
                {battery.chemistry}
              </Badge>
              <span
                className={cn(
                  'text-xs font-medium px-2.5 py-1 rounded-full border',
                  statusConfig[battery.status] || statusConfig.idle
                )}
              >
                {battery.status.charAt(0).toUpperCase() + battery.status.slice(1)}
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-0.5">
              VIN: {battery.vehicle?.vin || 'N/A'} •{' '}
              {battery.nominal_capacity_kwh} kWh • ID: {battery.id.slice(-8)}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={refreshing}
          className="gap-2"
        >
          <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
          {refreshing ? 'Refreshing...' : 'Refresh Data'}
        </Button>
      </div>

      {/* Main Content: Two Columns */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* LEFT COLUMN */}
        <div className="space-y-5">
          {/* Health Gauge */}
          <Card className="flex flex-col items-center py-6">
            <CardHeader className="pb-2 text-center w-full">
              <CardTitle className="text-sm text-center flex items-center justify-center gap-2">
                <Gauge className="w-4 h-4 text-primary" />
                Battery Health Twin
              </CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <HealthGauge score={battery.health_score} size={220} />
            </CardContent>
          </Card>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <MetricCard
              label="SOH"
              value={battery.soh.toFixed(1)}
              unit="%"
              icon={<Activity className="w-4 h-4" />}
              color={healthColor}
              subtitle="State of Health"
            />
            <MetricCard
              label="SOC"
              value={battery.soc.toFixed(1)}
              unit="%"
              icon={<Battery className="w-4 h-4" />}
              color="#00B4D8"
              subtitle="State of Charge"
            />
            <MetricCard
              label="Cycles"
              value={battery.cycle_count}
              icon={<RotateCcw className="w-4 h-4" />}
              color="#A78BFA"
              subtitle="Total charge cycles"
            />
            {latestTel && (
              <>
                <MetricCard
                  label="Temperature"
                  value={latestTel.temperature.toFixed(1)}
                  unit="°C"
                  icon={<Thermometer className="w-4 h-4" />}
                  color={latestTel.temperature > 45 ? '#EF4444' : '#F97316'}
                  subtitle={latestTel.temperature > 45 ? 'High — check cooling' : 'Normal range'}
                />
                <MetricCard
                  label="Voltage"
                  value={latestTel.voltage.toFixed(1)}
                  unit="V"
                  icon={<Zap className="w-4 h-4" />}
                  color="#00D68F"
                />
                <MetricCard
                  label="Int. Resistance"
                  value={(latestTel.internal_resistance * 1000).toFixed(1)}
                  unit="mΩ"
                  icon={<Activity className="w-4 h-4" />}
                  color="#F59E0B"
                  subtitle={latestTel.internal_resistance > 0.08 ? 'Elevated' : 'Normal'}
                />
              </>
            )}
          </div>

          {/* RUL Indicator */}
          {prediction && (
            <Card>
              <CardContent className="pt-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-secondary" />
                    <span className="font-semibold text-white text-sm">Remaining Useful Life</span>
                  </div>
                  <span className="text-2xl font-bold text-secondary">
                    {prediction.rul_days}
                    <span className="text-sm font-normal text-gray-400 ml-1">days</span>
                  </span>
                </div>
                <Progress
                  value={Math.min((prediction.rul_days / 1500) * 100, 100)}
                  className="h-2.5"
                  indicatorClassName={
                    prediction.rul_days < 200
                      ? 'bg-red-500'
                      : prediction.rul_days < 500
                      ? 'bg-yellow-500'
                      : undefined
                  }
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1.5">
                  <span>0 days</span>
                  <span className="text-gray-400">
                    ~{(prediction.rul_days / 365).toFixed(1)} years remaining
                  </span>
                  <span>1500 days</span>
                </div>

                {/* 30/90/180d predictions */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-border">
                  {[
                    { days: 30, soh: prediction.predicted_soh_30d },
                    { days: 90, soh: prediction.predicted_soh_90d },
                    { days: 180, soh: prediction.predicted_soh_180d },
                  ].map(({ days, soh }) => (
                    <div key={days} className="text-center">
                      <p className="text-xs text-gray-500">{days}d forecast</p>
                      <p
                        className="text-lg font-bold mt-1"
                        style={{ color: getHealthColor(soh) }}
                      >
                        {soh.toFixed(1)}%
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">
          {/* Degradation Chart */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-secondary" />
                SOH Degradation & Prediction
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DegradationChart prediction={prediction} height={260} />
            </CardContent>
          </Card>

          {/* Telemetry Chart */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                Live Telemetry (Last 24h)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TelemetryChart telemetry={telemetry} height={220} />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* AI Insights */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-white">AI Insights</h2>
          <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
            Powered by ML
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {aiInsights.map((insight, index) => (
            <motion.div
              key={insight.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                'glass rounded-xl p-4 border',
                insight.border
              )}
            >
              <div className={cn('p-2 rounded-lg w-fit mb-3', insight.bg)}>
                <span className={insight.color}>{insight.icon}</span>
              </div>
              <h3 className={cn('text-sm font-semibold mb-2', insight.color)}>
                {insight.title}
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed">{insight.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
