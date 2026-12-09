-- Admin-managed incident categories.
CREATE TABLE IF NOT EXISTS incident_categories (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP
);

INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-malware', 'MALWARE', 'Viruses, trojans, worms, spyware and other malicious software', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'MALWARE');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-phishing', 'PHISHING', 'Fraudulent emails, spoofed sites and credential-harvesting attempts', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'PHISHING');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-ransomware', 'RANSOMWARE', 'Data encryption or extortion attacks demanding payment', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'RANSOMWARE');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-unauthorized-access', 'UNAUTHORIZED_ACCESS', 'Access to systems or data without permission', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'UNAUTHORIZED_ACCESS');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-data-breach', 'DATA_BREACH', 'Leak, exposure or exfiltration of sensitive or classified data', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'DATA_BREACH');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-network-intrusion', 'NETWORK_INTRUSION', 'Scanning, brute force, lateral movement or perimeter breach', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'NETWORK_INTRUSION');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-insider-threat', 'INSIDER_THREAT', 'Malicious or negligent activity by someone with legitimate access', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'INSIDER_THREAT');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-denial-of-service', 'DENIAL_OF_SERVICE', 'Attacks that make a service slow or unavailable', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'DENIAL_OF_SERVICE');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-suspicious-activity', 'SUSPICIOUS_ACTIVITY', 'Unusual behaviour that needs investigation', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'SUSPICIOUS_ACTIVITY');
INSERT INTO incident_categories (id, name, description, active, created_at)
SELECT 'cat-other', 'OTHER', 'Anything that does not fit another category', TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM incident_categories WHERE name = 'OTHER');
