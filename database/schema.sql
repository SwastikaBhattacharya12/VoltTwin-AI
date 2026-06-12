-- =============================================================================
-- VoltTwin AI - Complete Database Schema
-- Database: Neon PostgreSQL
-- =============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- USER PROFILES
-- Extends Supabase Auth users with additional profile data
-- =============================================================================
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY,  -- References Supabase auth.users(id)
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'ev_owner'
        CHECK (role IN ('ev_owner', 'fleet_operator', 'service_center', 'manufacturer')),
    organization TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- VEHICLES
-- =============================================================================
CREATE TABLE IF NOT EXISTS vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER,
    vin TEXT UNIQUE,
    color TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_vehicles_user_id ON vehicles(user_id);

-- =============================================================================
-- BATTERIES
-- Core battery digital twin entity
-- =============================================================================
CREATE TABLE IF NOT EXISTS batteries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    chemistry TEXT NOT NULL DEFAULT 'NMC'
        CHECK (chemistry IN ('NMC', 'LFP', 'NCA', 'LCO', 'LMNO')),
    nominal_capacity_kwh NUMERIC(8,2),
    manufacture_date DATE,
    cycle_count INTEGER NOT NULL DEFAULT 0,
    health_score NUMERIC(5,2) NOT NULL DEFAULT 100.0
        CHECK (health_score >= 0 AND health_score <= 100),
    soh NUMERIC(5,2) NOT NULL DEFAULT 100.0
        CHECK (soh >= 0 AND soh <= 100),
    soc NUMERIC(5,2) NOT NULL DEFAULT 80.0
        CHECK (soc >= 0 AND soc <= 100),
    status TEXT NOT NULL DEFAULT 'normal'
        CHECK (status IN ('normal', 'warning', 'critical', 'unknown')),
    temperature_c NUMERIC(6,2),
    voltage_v NUMERIC(6,3),
    internal_resistance_mohm NUMERIC(8,4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_batteries_vehicle_id ON batteries(vehicle_id);
CREATE INDEX idx_batteries_status ON batteries(status);

-- =============================================================================
-- TELEMETRY
-- Time-series battery sensor readings (high-volume)
-- =============================================================================
CREATE TABLE IF NOT EXISTS telemetry (
    id BIGSERIAL PRIMARY KEY,
    battery_id UUID NOT NULL REFERENCES batteries(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    voltage NUMERIC(6,3),           -- Volts
    current NUMERIC(8,3),           -- Amperes (negative = discharging)
    temperature NUMERIC(6,2),       -- Celsius
    soc NUMERIC(5,2),               -- State of Charge %
    soh NUMERIC(5,2),               -- State of Health %
    power_kw NUMERIC(8,3),          -- Kilowatts (positive = charging)
    internal_resistance NUMERIC(8,4), -- mOhm
    cycle_count INTEGER,
    cell_voltage_min NUMERIC(6,4),  -- Minimum cell voltage
    cell_voltage_max NUMERIC(6,4),  -- Maximum cell voltage
    cell_temp_min NUMERIC(6,2),     -- Minimum cell temperature
    cell_temp_max NUMERIC(6,2)      -- Maximum cell temperature
);

CREATE INDEX idx_telemetry_battery_id ON telemetry(battery_id);
CREATE INDEX idx_telemetry_timestamp ON telemetry(timestamp DESC);
CREATE INDEX idx_telemetry_battery_timestamp ON telemetry(battery_id, timestamp DESC);

-- =============================================================================
-- PREDICTIONS
-- ML model outputs for SOH forecasting
-- =============================================================================
CREATE TABLE IF NOT EXISTS predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    battery_id UUID NOT NULL REFERENCES batteries(id) ON DELETE CASCADE,
    predicted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    current_soh NUMERIC(5,2),
    predicted_soh_30d NUMERIC(5,2),
    predicted_soh_90d NUMERIC(5,2),
    predicted_soh_180d NUMERIC(5,2),
    rul_days INTEGER,                           -- Remaining Useful Life in days
    rul_cycles INTEGER,                         -- Remaining Useful Life in cycles
    confidence NUMERIC(4,3),                    -- 0.0 - 1.0
    model_version TEXT NOT NULL DEFAULT 'v1.0',
    features_used JSONB,                        -- Feature snapshot used for prediction
    soh_trajectory JSONB                        -- Array of {date, soh} for chart rendering
);

CREATE INDEX idx_predictions_battery_id ON predictions(battery_id);
CREATE INDEX idx_predictions_predicted_at ON predictions(predicted_at DESC);

-- =============================================================================
-- ALERTS
-- Automated and threshold-based alerts
-- =============================================================================
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    battery_id UUID NOT NULL REFERENCES batteries(id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL
        CHECK (alert_type IN ('thermal', 'degradation', 'charge', 'anomaly', 'voltage', 'rul', 'maintenance')),
    severity TEXT NOT NULL DEFAULT 'medium'
        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    message TEXT NOT NULL,
    details JSONB,                              -- Extra context (sensor readings, thresholds)
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_battery_id ON alerts(battery_id);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_is_read ON alerts(is_read);
CREATE INDEX idx_alerts_created_at ON alerts(created_at DESC);

-- =============================================================================
-- SIMULATIONS
-- Scenario simulation inputs and results
-- =============================================================================
CREATE TABLE IF NOT EXISTS simulations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    battery_id UUID NOT NULL REFERENCES batteries(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    scenario_type TEXT NOT NULL
        CHECK (scenario_type IN ('fast_charge', 'heat_stress', 'deep_discharge', 'normal', 'cold_weather')),
    parameters JSONB NOT NULL,                  -- Simulation input parameters
    results JSONB,                              -- Simulation output
    soh_trajectory JSONB,                       -- {date, soh} array for chart
    final_soh NUMERIC(5,2),
    degradation_pct NUMERIC(5,2),
    estimated_range_loss_pct NUMERIC(5,2),
    recommendations JSONB,                      -- Array of recommendation strings
    status TEXT NOT NULL DEFAULT 'completed'
        CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_simulations_battery_id ON simulations(battery_id);
CREATE INDEX idx_simulations_user_id ON simulations(user_id);

-- =============================================================================
-- TRIGGER: Auto-update updated_at timestamps
-- =============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_profiles_updated_at
    BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_batteries_updated_at
    BEFORE UPDATE ON batteries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- VIEWS
-- =============================================================================

-- Battery overview with vehicle info
CREATE OR REPLACE VIEW battery_overview AS
SELECT
    b.id AS battery_id,
    b.chemistry,
    b.nominal_capacity_kwh,
    b.health_score,
    b.soh,
    b.soc,
    b.status,
    b.cycle_count,
    b.updated_at,
    v.id AS vehicle_id,
    v.user_id,
    v.make,
    v.model,
    v.year,
    v.vin
FROM batteries b
JOIN vehicles v ON b.vehicle_id = v.id;

-- Latest telemetry per battery
CREATE OR REPLACE VIEW latest_telemetry AS
SELECT DISTINCT ON (battery_id)
    battery_id,
    timestamp,
    voltage,
    current,
    temperature,
    soc,
    soh,
    power_kw,
    internal_resistance,
    cycle_count
FROM telemetry
ORDER BY battery_id, timestamp DESC;

-- Unread alert counts per user
CREATE OR REPLACE VIEW user_alert_counts AS
SELECT
    v.user_id,
    COUNT(*) FILTER (WHERE a.is_read = FALSE) AS unread_count,
    COUNT(*) FILTER (WHERE a.severity = 'critical' AND a.is_read = FALSE) AS critical_count,
    COUNT(*) FILTER (WHERE a.severity = 'high' AND a.is_read = FALSE) AS high_count
FROM alerts a
JOIN batteries b ON a.battery_id = b.id
JOIN vehicles v ON b.vehicle_id = v.id
GROUP BY v.user_id;
