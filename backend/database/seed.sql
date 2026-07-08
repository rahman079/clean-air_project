USE clean_city_copilot;

-- Wards
INSERT INTO wards (name, city, population, center_lat, center_lng) VALUES
('Ward 9',  'Patna', 42000, 25.6100, 85.1400),
('Ward 12', 'Patna', 38500, 25.6200, 85.1550),
('Ward 5',  'Patna', 51000, 25.5950, 85.1250);

-- Users (password for all demo users is: Password@123 — bcrypt hash below)
-- Hash generated with bcrypt rounds=10
INSERT INTO users (name, email, password_hash, phone, role, ward_id) VALUES
('Asha Kumari',   'citizen@demo.com', '$2b$10$9J8y0m4z8Qe0m1c7l2p9UuQe0m1c7l2p9UuQe0m1c7l2p9UuQe0m', '9800000001', 'citizen', 1),
('Officer Raj',   'officer@demo.com', '$2b$10$9J8y0m4z8Qe0m1c7l2p9UuQe0m1c7l2p9UuQe0m1c7l2p9UuQe0m', '9800000002', 'officer', 1),
('City Admin',    'admin@demo.com',   '$2b$10$9J8y0m4z8Qe0m1c7l2p9UuQe0m1c7l2p9UuQe0m1c7l2p9UuQe0m', '9800000003', 'admin', NULL);

-- NOTE: the hash above is a placeholder. Run `node src/utils/hashSeedPasswords.js`
-- (see backend README) to generate real bcrypt hashes before using this seed,
-- or just register fresh accounts through the API.

-- Cleaning teams
INSERT INTO cleaning_teams (name, vehicle_number, capacity_kg, ward_id, current_lat, current_lng, status) VALUES
('Truck Alpha', 'BR-01-AB-1234', 2000, 1, 25.6105, 85.1405, 'idle'),
('Truck Bravo', 'BR-01-AB-5678', 2500, 2, 25.6205, 85.1555, 'idle'),
('Truck Charlie','BR-01-AB-9012', 1800, 3, 25.5955, 85.1255, 'idle');

-- Sample complaints
INSERT INTO complaints (user_id, ward_id, category, description, ai_confidence, ai_severity, status, latitude, longitude, address_text) VALUES
(1, 1, 'garbage', 'Overflowing bin near market road', 97.20, 'critical', 'pending', 25.6110, 85.1410, 'Market Road, Ward 9'),
(1, 2, 'broken_road', 'Large pothole causing traffic', 88.50, 'high', 'under_review', 25.6210, 85.1560, 'Station Road, Ward 12'),
(1, 3, 'waterlogging', 'Waterlogged street after rain', 91.00, 'high', 'pending', 25.5960, 85.1260, 'Gandhi Chowk, Ward 5');

-- Sample predictions
INSERT INTO predictions (ward_id, category, probability, risk_level, factors_json, predicted_for_date) VALUES
(1, 'garbage_overflow', 92.00, 'critical', JSON_OBJECT('recentComplaints', 14, 'festivalNearby', true, 'weather', 'clear'), CURDATE() + INTERVAL 1 DAY),
(2, 'road_damage',      64.00, 'medium',   JSON_OBJECT('recentComplaints', 5, 'festivalNearby', false, 'weather', 'rain'), CURDATE() + INTERVAL 1 DAY),
(3, 'high_pollution',   78.00, 'high',     JSON_OBJECT('recentComplaints', 9, 'festivalNearby', false, 'weather', 'dry'), CURDATE() + INTERVAL 1 DAY);
