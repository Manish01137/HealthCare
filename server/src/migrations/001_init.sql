-- Rural Health Connect — initial schema
-- Run via `npm run migrate`.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Enums ──────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('patient', 'doctor', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE urgency_level AS ENUM ('low', 'medium', 'high');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── users ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid        TEXT UNIQUE,
  name                TEXT NOT NULL,
  phone               TEXT NOT NULL UNIQUE,
  role                user_role NOT NULL DEFAULT 'patient',
  language_preference TEXT NOT NULL DEFAULT 'en',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── doctors ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS doctors (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  specialty        TEXT NOT NULL,
  qualification    TEXT,
  bio              TEXT,
  clinic_address   TEXT,
  lat              DOUBLE PRECISION,
  lng              DOUBLE PRECISION,
  profile_photo    TEXT,
  is_verified      BOOLEAN NOT NULL DEFAULT FALSE,
  availability_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doctors_specialty ON doctors(specialty);
CREATE INDEX IF NOT EXISTS idx_doctors_verified ON doctors(is_verified);
CREATE INDEX IF NOT EXISTS idx_doctors_location ON doctors(lat, lng);

-- ── appointments ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id   UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  date        DATE NOT NULL,
  time_slot   TEXT NOT NULL,
  status      appointment_status NOT NULL DEFAULT 'pending',
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- prevent double-booking the same doctor slot
  UNIQUE (doctor_id, date, time_slot)
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date ON appointments(doctor_id, date);

-- ── prescriptions ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prescriptions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  doctor_id      UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  patient_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  medicines_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  instructions   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON prescriptions(patient_id);

-- ── medicine_reminders ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS medicine_reminders (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  medicine_name       TEXT NOT NULL,
  dosage              TEXT,
  frequency           TEXT,
  start_date          DATE NOT NULL,
  end_date            DATE,
  reminder_times_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reminders_active ON medicine_reminders(is_active);
CREATE INDEX IF NOT EXISTS idx_reminders_patient ON medicine_reminders(patient_id);

-- ── symptom_logs ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS symptom_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symptoms_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_response   TEXT,
  urgency_level urgency_level,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_symptom_logs_patient ON symptom_logs(patient_id);
