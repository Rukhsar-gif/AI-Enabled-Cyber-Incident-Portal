-- Defence Cyber Safety Portal
-- Add defence-specific incident classification fields

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS affected_asset VARCHAR(255);

ALTER TABLE incidents
ADD COLUMN IF NOT EXISTS asset_criticality VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_incidents_affected_asset
    ON incidents (affected_asset);

CREATE INDEX IF NOT EXISTS idx_incidents_asset_criticality
    ON incidents (asset_criticality);
