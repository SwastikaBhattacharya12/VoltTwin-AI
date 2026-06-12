export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  vin: string;
}

export interface Battery {
  id: string;
  vehicle_id: string;
  chemistry: string;
  nominal_capacity_kwh: number;
  health_score: number;
  soh: number;
  soc: number;
  status: 'charging' | 'discharging' | 'idle' | 'critical' | 'offline';
  cycle_count: number;
  created_at: string;
  vehicle?: Vehicle;
}

export interface BatteryDetail extends Battery {
  latest_telemetry: Telemetry[];
}

export interface Telemetry {
  id: string;
  battery_id: string;
  timestamp: string;
  voltage: number;
  current: number;
  temperature: number;
  soc: number;
  soh: number;
  power_kw: number;
  internal_resistance: number;
  cycle_count: number;
}

export interface Prediction {
  id: string;
  battery_id: string;
  predicted_at: string;
  predicted_soh_30d: number;
  predicted_soh_90d: number;
  predicted_soh_180d: number;
  rul_days: number;
  confidence: number;
  model_version: string;
  soh_trajectory?: { date: string; soh: number; type: 'historical' | 'predicted' }[];
}

export interface Alert {
  id: string;
  battery_id: string;
  alert_type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  message: string;
  is_read: boolean;
  created_at: string;
  battery?: Battery;
}

export interface SimulationRequest {
  battery_id: string;
  scenario_type: 'fast_charge' | 'heat_stress' | 'deep_discharge' | 'normal_use';
  temperature_c: number;
  charge_rate_c: number;
  depth_of_discharge: number;
  duration_days: number;
}

export interface SimulationResult {
  id: string;
  battery_id: string;
  scenario_type: string;
  duration_days?: number;
  soh_trajectory: { day: number; soh: number }[];
  final_soh: number;
  degradation_pct: number;
  estimated_range_loss_pct: number;
  recommendations: { text: string; positive: boolean }[];
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
  role?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
}

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';
export type BatteryStatus = 'charging' | 'discharging' | 'idle' | 'critical' | 'offline';
export type ScenarioType = 'fast_charge' | 'heat_stress' | 'deep_discharge' | 'normal_use';
