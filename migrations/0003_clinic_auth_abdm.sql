PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS clinics (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO clinics (id, name) VALUES ('demo-clinic', 'AAROGYA PULSE Demo Clinic');

ALTER TABLE patients ADD COLUMN clinic_id TEXT NOT NULL DEFAULT 'demo-clinic';
CREATE INDEX IF NOT EXISTS idx_patients_clinic_name ON patients(clinic_id, full_name);

CREATE TABLE IF NOT EXISTS clinic_memberships (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  clinic_id TEXT NOT NULL REFERENCES clinics(id),
  role TEXT NOT NULL CHECK (role IN ('clinic_admin','clinician','receptionist','viewer')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(email, clinic_id)
);

CREATE TABLE IF NOT EXISTS abdm_linkages (
  id TEXT PRIMARY KEY,
  clinic_id TEXT NOT NULL REFERENCES clinics(id),
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  abha_address TEXT,
  status TEXT NOT NULL DEFAULT 'not_linked' CHECK (status IN ('not_linked','sandbox_linked','production_linked','revoked')),
  external_reference TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(clinic_id, patient_id)
);

CREATE INDEX IF NOT EXISTS idx_abdm_linkages_clinic ON abdm_linkages(clinic_id, status);
