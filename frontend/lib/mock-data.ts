import type { Battery, Telemetry, Prediction, Alert, SimulationResult } from '@/types';
import { subHours, subDays, addDays, format } from 'date-fns';

const now = new Date();

export const mockBatteries: Battery[] = [
  {
    id: 'bat-001',
    vehicle_id: 'veh-001',
    chemistry: 'NMC',
    nominal_capacity_kwh: 75,
    health_score: 92,
    soh: 92.3,
    soc: 78.5,
    status: 'idle',
    cycle_count: 412,
    created_at: subDays(now, 180).toISOString(),
    vehicle: {
      id: 'veh-001',
      make: 'Tesla',
      model: 'Model 3',
      year: 2022,
      vin: '5YJ3E1EA1NF000001',
    },
  },
  {
    id: 'bat-002',
    vehicle_id: 'veh-002',
    chemistry: 'LFP',
    nominal_capacity_kwh: 60,
    health_score: 71,
    soh: 71.8,
    soc: 45.2,
    status: 'charging',
    cycle_count: 891,
    created_at: subDays(now, 540).toISOString(),
    vehicle: {
      id: 'veh-002',
      make: 'BYD',
      model: 'Atto 3',
      year: 2021,
      vin: 'LGXCE4B10ME000002',
    },
  },
  {
    id: 'bat-003',
    vehicle_id: 'veh-003',
    chemistry: 'NCA',
    nominal_capacity_kwh: 100,
    health_score: 45,
    soh: 45.1,
    soc: 22.0,
    status: 'critical',
    cycle_count: 1842,
    created_at: subDays(now, 1095).toISOString(),
    vehicle: {
      id: 'veh-003',
      make: 'Rivian',
      model: 'R1T',
      year: 2020,
      vin: '7FTTW0C20NA000003',
    },
  },
];

// Generate 48 hours of telemetry data
export const mockTelemetry: Telemetry[] = Array.from({ length: 48 }, (_, i) => {
  const timestamp = subHours(now, 48 - i).toISOString();
  const progress = i / 48;
  const noise = () => (Math.random() - 0.5) * 2;

  return {
    id: `tel-${i.toString().padStart(3, '0')}`,
    battery_id: 'bat-001',
    timestamp,
    voltage: 380 + progress * 20 + noise() * 5,
    current: -15 + Math.sin(progress * Math.PI * 4) * 30 + noise() * 3,
    temperature: 25 + Math.sin(progress * Math.PI * 2) * 8 + noise() * 2,
    soc: 20 + progress * 60 + noise() * 3,
    soh: 92.3 - progress * 0.01 + noise() * 0.1,
    power_kw: (-15 + Math.sin(progress * Math.PI * 4) * 30) * (380 + progress * 20) / 1000,
    internal_resistance: 0.045 + noise() * 0.002,
    cycle_count: 412,
  };
});

// SOH trajectory for prediction chart
const historicalPoints = Array.from({ length: 12 }, (_, i) => ({
  date: format(subDays(now, 180 - i * 15), 'MMM d'),
  soh: 100 - i * 0.65 - Math.random() * 0.3,
  type: 'historical' as const,
}));

const predictedPoints = Array.from({ length: 12 }, (_, i) => ({
  date: format(addDays(now, i * 15), 'MMM d'),
  soh: 92.3 - i * 0.8 - Math.random() * 0.2,
  type: 'predicted' as const,
}));

export const mockPrediction: Prediction = {
  id: 'pred-001',
  battery_id: 'bat-001',
  predicted_at: now.toISOString(),
  predicted_soh_30d: 91.5,
  predicted_soh_90d: 89.8,
  predicted_soh_180d: 87.2,
  rul_days: 890,
  confidence: 94.2,
  model_version: 'v2.1.0',
  soh_trajectory: [...historicalPoints, ...predictedPoints],
};

export const mockAlerts: Alert[] = [
  {
    id: 'alt-001',
    battery_id: 'bat-003',
    alert_type: 'CRITICAL_SOH',
    severity: 'critical',
    message: 'Battery SOH has fallen below 50%. Immediate inspection required.',
    is_read: false,
    created_at: subHours(now, 2).toISOString(),
    battery: mockBatteries[2],
  },
  {
    id: 'alt-002',
    battery_id: 'bat-003',
    alert_type: 'HIGH_TEMPERATURE',
    severity: 'high',
    message: 'Battery temperature exceeded 45°C during last charging session.',
    is_read: false,
    created_at: subHours(now, 5).toISOString(),
    battery: mockBatteries[2],
  },
  {
    id: 'alt-003',
    battery_id: 'bat-002',
    alert_type: 'FAST_DEGRADATION',
    severity: 'high',
    message: 'Degradation rate is 2x faster than average for this battery chemistry.',
    is_read: false,
    created_at: subHours(now, 12).toISOString(),
    battery: mockBatteries[1],
  },
  {
    id: 'alt-004',
    battery_id: 'bat-002',
    alert_type: 'LOW_SOC',
    severity: 'medium',
    message: 'State of charge dropped below 20%. Consider charging soon.',
    is_read: true,
    created_at: subDays(now, 1).toISOString(),
    battery: mockBatteries[1],
  },
  {
    id: 'alt-005',
    battery_id: 'bat-001',
    alert_type: 'MAINTENANCE_DUE',
    severity: 'low',
    message: 'Scheduled maintenance check due in 30 days (500 cycles).',
    is_read: true,
    created_at: subDays(now, 2).toISOString(),
    battery: mockBatteries[0],
  },
];

export const mockSimulationResult: SimulationResult = {
  id: 'sim-001',
  battery_id: 'bat-001',
  scenario_type: 'fast_charge',
  soh_trajectory: Array.from({ length: 30 }, (_, i) => ({
    day: i,
    soh: 92.3 - i * 0.12 - Math.random() * 0.05,
  })),
  final_soh: 88.7,
  degradation_pct: 3.6,
  estimated_range_loss_pct: 4.1,
  recommendations: [
    { text: 'Limit fast charging to 3x per week to reduce degradation', positive: false },
    { text: 'Maintain charging temperature between 15-25°C', positive: true },
    { text: 'Avoid charging to 100% for daily use', positive: false },
    { text: 'Current cycle count suggests battery replacement in ~2 years', positive: true },
  ],
  created_at: now.toISOString(),
};
