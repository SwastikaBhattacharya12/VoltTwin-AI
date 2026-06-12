-- =============================================================================
-- VoltTwin AI - Seed Data for Development
-- Run this AFTER schema.sql
-- =============================================================================

-- Demo user profile (matches Supabase demo auth user)
INSERT INTO user_profiles (id, full_name, role, organization) VALUES
    ('00000000-0000-0000-0000-000000000001', 'Alex Johnson', 'fleet_operator', 'VoltFleet Inc.'),
    ('00000000-0000-0000-0000-000000000002', 'Sarah Chen', 'ev_owner', NULL),
    ('00000000-0000-0000-0000-000000000003', 'Mike Rodriguez', 'service_center', 'EV Care Center')
ON CONFLICT (id) DO NOTHING;

-- Vehicles
INSERT INTO vehicles (id, user_id, make, model, year, vin) VALUES
    ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Tesla', 'Model 3', 2021, 'VIN1TEST000001'),
    ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Tesla', 'Model Y', 2022, 'VIN1TEST000002'),
    ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Rivian', 'R1T', 2023, 'VIN1TEST000003'),
    ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000002', 'BMW', 'i4', 2022, 'VIN2TEST000001')
ON CONFLICT (id) DO NOTHING;

-- Batteries (varied health states for demo)
INSERT INTO batteries (id, vehicle_id, chemistry, nominal_capacity_kwh, cycle_count, health_score, soh, soc, status) VALUES
    ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'NMC', 75.0, 312,  92.4, 92.4, 78.0, 'normal'),
    ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'NMC', 82.0, 587,  71.2, 71.2, 45.0, 'warning'),
    ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'LFP', 135.0, 891, 45.6, 45.6, 12.0, 'critical'),
    ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', 'NMC', 80.7, 156,  97.1, 97.1, 91.0, 'normal')
ON CONFLICT (id) DO NOTHING;

-- Sample alerts
INSERT INTO alerts (battery_id, alert_type, severity, message, is_read) VALUES
    ('20000000-0000-0000-0000-000000000003', 'degradation', 'critical', 'Battery health has dropped below 50%. Immediate service recommended.', FALSE),
    ('20000000-0000-0000-0000-000000000003', 'charge',      'critical', 'State of Charge critically low at 12%. Charge immediately.', FALSE),
    ('20000000-0000-0000-0000-000000000002', 'degradation', 'high',     'Battery degradation accelerating. SOH at 71.2%.', FALSE),
    ('20000000-0000-0000-0000-000000000002', 'thermal',     'medium',   'Elevated temperature detected during last charge cycle (43°C).', FALSE),
    ('20000000-0000-0000-0000-000000000001', 'maintenance', 'low',      'Scheduled maintenance check due in 30 days.', TRUE);
