import { initializeApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: import.meta.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.REACT_APP_FIREBASE_PROJECT_ID,
  appId: import.meta.env.REACT_APP_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

/**
 * Create (once) an invisible reCAPTCHA verifier bound to a DOM element.
 * Firebase phone auth requires this for OTP requests.
 */
export function getRecaptcha(containerId = 'recaptcha-container') {
  if (!window._rhcRecaptcha) {
    window._rhcRecaptcha = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
    });
  }
  return window._rhcRecaptcha;
}

/**
 * Send an OTP to an E.164 phone number. Returns a confirmationResult whose
 * .confirm(code) completes sign-in.
 */
export function sendOtp(phoneE164) {
  return signInWithPhoneNumber(auth, phoneE164, getRecaptcha());
}
