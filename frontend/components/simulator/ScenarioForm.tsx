'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Thermometer, Battery, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Battery as BatteryType, SimulationRequest, ScenarioType } from '@/types';

interface ScenarioFormProps {
  batteries: BatteryType[];
  onSubmit: (data: SimulationRequest) => void;
  loading?: boolean;
}

interface ScenarioCard {
  type: ScenarioType;
  label: string;
  description: string;
  icon: React.ReactNode;
  defaultTemp: number;
  defaultRate: number;
  defaultDod: number;
  risk: 'low' | 'medium' | 'high';
}

const scenarios: ScenarioCard[] = [
  {
    type: 'fast_charge',
    label: 'Fast Charge',
    description: 'High C-rate charging stress test',
    icon: <Zap className="w-5 h-5" />,
    defaultTemp: 35,
    defaultRate: 2.5,
    defaultDod: 80,
    risk: 'high',
  },
  {
    type: 'heat_stress',
    label: 'Heat Stress',
    description: 'High temperature operation scenario',
    icon: <Thermometer className="w-5 h-5" />,
    defaultTemp: 55,
    defaultRate: 0.5,
    defaultDod: 70,
    risk: 'high',
  },
  {
    type: 'deep_discharge',
    label: 'Deep Discharge',
    description: 'Full capacity usage cycling',
    icon: <Battery className="w-5 h-5" />,
    defaultTemp: 25,
    defaultRate: 0.5,
    defaultDod: 95,
    risk: 'medium',
  },
  {
    type: 'normal_use',
    label: 'Normal Use',
    description: 'Typical daily driving pattern',
    icon: <CheckCircle className="w-5 h-5" />,
    defaultTemp: 22,
    defaultRate: 0.3,
    defaultDod: 60,
    risk: 'low',
  },
];

const riskConfig = {
  low: 'text-primary border-primary/30 bg-primary/10',
  medium: 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  high: 'text-red-400 border-red-500/30 bg-red-500/10',
};

export default function ScenarioForm({ batteries, onSubmit, loading }: ScenarioFormProps) {
  const [batteryId, setBatteryId] = useState(batteries[0]?.id || '');
  const [scenario, setScenario] = useState<ScenarioType>('normal_use');
  const [temperature, setTemperature] = useState(22);
  const [chargeRate, setChargeRate] = useState(0.3);
  const [dod, setDod] = useState(60);
  const [duration, setDuration] = useState(30);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleScenarioSelect = (s: ScenarioCard) => {
    setScenario(s.type);
    setTemperature(s.defaultTemp);
    setChargeRate(s.defaultRate);
    setDod(s.defaultDod);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!batteryId) newErrors.battery = 'Please select a battery';
    if (duration < 1) newErrors.duration = 'Duration must be at least 1 day';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      battery_id: batteryId,
      scenario_type: scenario,
      temperature_c: temperature,
      charge_rate_c: chargeRate,
      depth_of_discharge: dod,
      duration_days: duration,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Battery Selection */}
      <div className="space-y-2">
        <Label>Select Battery</Label>
        <Select value={batteryId} onValueChange={setBatteryId}>
          <SelectTrigger className={errors.battery ? 'border-red-500' : ''}>
            <SelectValue placeholder="Choose a battery..." />
          </SelectTrigger>
          <SelectContent>
            {batteries.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.vehicle?.make} {b.vehicle?.model} ({b.chemistry}) — {b.health_score}% health
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.battery && (
          <p className="text-xs text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {errors.battery}
          </p>
        )}
      </div>

      {/* Scenario Type */}
      <div className="space-y-2">
        <Label>Scenario Type</Label>
        <div className="grid grid-cols-2 gap-2">
          {scenarios.map((s) => (
            <motion.button
              key={s.type}
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleScenarioSelect(s)}
              className={cn(
                'flex flex-col items-start gap-2 p-3 rounded-lg border text-left transition-all duration-200',
                scenario === s.type
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-muted/50 text-gray-400 hover:border-gray-600 hover:text-white'
              )}
            >
              <div className="flex items-center justify-between w-full">
                <div
                  className={cn(
                    'p-1.5 rounded-md',
                    scenario === s.type ? 'bg-primary/20' : 'bg-muted'
                  )}
                >
                  {s.icon}
                </div>
                <span
                  className={cn(
                    'text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded border',
                    riskConfig[s.risk]
                  )}
                >
                  {s.risk}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold">{s.label}</p>
                <p className="text-xs opacity-70 mt-0.5">{s.description}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-5">
        {/* Temperature */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label>Temperature</Label>
            <span className="text-sm text-primary font-semibold">{temperature}°C</span>
          </div>
          <Slider
            min={0}
            max={70}
            step={1}
            value={[temperature]}
            onValueChange={([v]) => setTemperature(v)}
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>0°C</span>
            <span>70°C</span>
          </div>
        </div>

        {/* Charge Rate */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label>Charge Rate</Label>
            <span className="text-sm text-primary font-semibold">{chargeRate.toFixed(1)}C</span>
          </div>
          <Slider
            min={1}
            max={30}
            step={1}
            value={[chargeRate * 10]}
            onValueChange={([v]) => setChargeRate(v / 10)}
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>0.1C</span>
            <span>3.0C</span>
          </div>
        </div>

        {/* Depth of Discharge */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label>Depth of Discharge</Label>
            <span className="text-sm text-primary font-semibold">{dod}%</span>
          </div>
          <Slider
            min={10}
            max={100}
            step={5}
            value={[dod]}
            onValueChange={([v]) => setDod(v)}
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>10%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Duration */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label>Duration</Label>
            <span className="text-sm text-primary font-semibold">
              {duration} {duration === 1 ? 'day' : 'days'}
            </span>
          </div>
          <Slider
            min={1}
            max={365}
            step={1}
            value={[duration]}
            onValueChange={([v]) => setDuration(v)}
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>1 day</span>
            <span>365 days</span>
          </div>
        </div>
      </div>

      <Button
        type="submit"
        variant="gradient"
        className="w-full"
        loading={loading}
      >
        <Zap className="w-4 h-4" />
        Run Simulation
      </Button>
    </form>
  );
}
