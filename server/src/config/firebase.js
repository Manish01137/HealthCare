import admin from 'firebase-admin';
import { env } from './env.js';

let initialized = false;

/**
 * Lazily initialize the Firebase Admin SDK. Supports either an inline
 * service-account JSON string (FIREBASE_SERVICE_ACCOUNT) or the standard
 * GOOGLE_APPLICATION_CREDENTIALS file path.
 */
function ensureInitialized() {
  if (initialized) return;

  try {
    if (env.firebaseServiceAccount) {
      const credentials = JSON.parse(env.firebaseServiceAccount);
      admin.initializeApp({ credential: admin.credential.cert(credentials) });
    } else {
      // Falls back to GOOGLE_APPLICATION_CREDENTIALS if set.
      admin.initializeApp();
    }
    initialized = true;
  } catch (err) {
    console.error('[firebase] Failed to initialize Admin SDK:', err.message);
    throw err;
  }
}

/**
 * Verify a Firebase phone-OTP ID token and return its decoded payload
 * (contains uid and phone_number).
 */
export async function verifyFirebaseIdToken(idToken) {
  ensureInitialized();
  return admin.auth().verifyIdToken(idToken);
}
