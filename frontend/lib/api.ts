import axios from 'axios';
import type {
  Battery,
  BatteryDetail,
  Telemetry,
  Prediction,
  Alert,
  SimulationRequest,
  SimulationResult,
} from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor: attach Authorization token from localStorage
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('volttwin_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('volttwin_token');
        localStorage.removeItem('volttwin_session');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Battery endpoints
export const getBatteries = async (): Promise<Battery[]> => {
  const { data } = await apiClient.get<Battery[]>('/batteries/');
  return data;
};

export const getBatteryDetail = async (id: string): Promise<BatteryDetail> => {
  const { data } = await apiClient.get<BatteryDetail>(`/batteries/${id}`);
  return data;
};

export const createBattery = async (batteryData: {
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  vehicle_vin?: string;
  chemistry: string;
  nominal_capacity_kwh: number;
}): Promise<Battery> => {
  const { data } = await apiClient.post<Battery>('/batteries/', batteryData);
  return data;
};

export const deleteBattery = async (id: string): Promise<void> => {
  await apiClient.delete(`/batteries/${id}`);
};

// Telemetry endpoints
export const getTelemetry = async (batteryId: string, hours = 24): Promise<Telemetry[]> => {
  const { data } = await apiClient.get<Telemetry[]>(
    `/telemetry/battery/${batteryId}?hours=${hours}`
  );
  return data;
};

export const simulateTelemetry = async (batteryId: string): Promise<Telemetry> => {
  const { data } = await apiClient.post<Telemetry>(`/telemetry/simulate/${batteryId}`);
  return data;
};

// Prediction endpoints
export const getLatestPrediction = async (batteryId: string): Promise<Prediction> => {
  const { data } = await apiClient.get<Prediction>(`/predictions/battery/${batteryId}/latest`);
  return data;
};

export const runPrediction = async (batteryId: string): Promise<Prediction> => {
  const { data } = await apiClient.post<Prediction>(`/predictions/battery/${batteryId}/run`);
  return data;
};

// Alert endpoints
export const getAlerts = async (params?: {
  battery_id?: string;
  severity?: string;
  is_read?: boolean;
  skip?: number;
  limit?: number;
}): Promise<Alert[]> => {
  const { data } = await apiClient.get<Alert[]>('/alerts/', { params });
  return data;
};

export const markAlertRead = async (id: string): Promise<void> => {
  await apiClient.put(`/alerts/${id}/read`);
};

export const dismissAlert = async (id: string): Promise<void> => {
  await apiClient.delete(`/alerts/${id}`);
};

// Simulation endpoints
export const runSimulation = async (data: SimulationRequest): Promise<SimulationResult> => {
  const { data: result } = await apiClient.post<SimulationResult>('/simulations/run', data);
  return result;
};

export default apiClient;
