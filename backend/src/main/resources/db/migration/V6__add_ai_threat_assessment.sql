ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_predicted_category VARCHAR(255);

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_confidence_score DOUBLE PRECISION;

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_predicted_severity VARCHAR(255);

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_suggested_risk_score INTEGER;

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_suggested_priority VARCHAR(255);

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_matched_indicators JSONB;

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_recommendations JSONB;

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_category_probabilities JSONB;

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_reviewed BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_reviewed_by VARCHAR(255);

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS ai_reviewed_at TIMESTAMP;