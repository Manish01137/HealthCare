import { z } from 'zod';
import { query } from '../config/db.js';
import { verifyFirebaseIdToken } from '../config/firebase.js';
import { signToken } from '../middleware/auth.js';
import { asyncHandler, ApiError } from '../utils/asyncHandler.js';

const sessionSchema = z.object({
  idToken: z.string().min(10),
});

const onboardSchema = z.object({
  idToken: z.string().min(10),
  name: z.string().min(2).max(120),
  role: z.enum(['patient', 'doctor']),
  languagePreference: z.enum(['en', 'hi', 'kn']).default('en'),
});

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    role: row.role,
    languagePreference: row.language_preference,
  };
}

/**
 * POST /api/auth/session
 * Exchange a Firebase phone-OTP ID token for an app session.
 * If the user already exists, returns a JWT; otherwise tells the client to
 * show the onboarding form.
 */
export const createSession = asyncHandler(async (req, res) => {
  const { idToken } = sessionSchema.parse(req.body);
  const decoded = await verifyFirebaseIdToken(idToken);

  const phone = decoded.phone_number;
  if (!phone) throw new ApiError(400, 'Firebase token has no phone number');

  const { rows } = await query(
    'SELECT * FROM users WHERE firebase_uid = $1 OR phone = $2 LIMIT 1',
    [decoded.uid, phone]
  );

  if (rows.length === 0) {
    return res.json({ needsOnboarding: true, phone });
  }

  const user = rows[0];
  // Backfill firebase_uid if the row pre-existed by phone.
  if (!user.firebase_uid) {
    await query('UPDATE users SET firebase_uid = $1 WHERE id = $2', [decoded.uid, user.id]);
  }

  res.json({ token: signToken(user), user: publicUser(user) });
});

/**
 * POST /api/auth/onboard
 * Create the user row after first OTP login, then return a session.
 */
export const onboard = asyncHandler(async (req, res) => {
  const { idToken, name, role, languagePreference } = onboardSchema.parse(req.body);
  const decoded = await verifyFirebaseIdToken(idToken);

  const phone = decoded.phone_number;
  if (!phone) throw new ApiError(400, 'Firebase token has no phone number');

  const existing = await query('SELECT id FROM users WHERE phone = $1', [phone]);
  if (existing.rows.length > 0) {
    throw new ApiError(409, 'An account already exists for this phone number');
  }

  const { rows } = await query(
    `INSERT INTO users (firebase_uid, name, phone, role, language_preference)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [decoded.uid, name, phone, role, languagePreference]
  );

  const user = rows[0];

  // Doctors get a (verification-pending) doctor profile created up front.
  if (role === 'doctor') {
    await query(
      `INSERT INTO doctors (user_id, specialty) VALUES ($1, $2)
       ON CONFLICT (user_id) DO NOTHING`,
      [user.id, 'General Physician']
    );
  }

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

/** GET /api/auth/me — return the current user. */
export const me = asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  if (rows.length === 0) throw new ApiError(404, 'User not found');
  res.json({ user: publicUser(rows[0]) });
});
