import twilio from 'twilio';
import { env } from '../config/env.js';

const client =
  env.twilio.accountSid && env.twilio.authToken
    ? twilio(env.twilio.accountSid, env.twilio.authToken)
    : null;

/**
 * Send an SMS. In development without Twilio configured, logs to console
 * instead of failing so the app stays runnable.
 */
export async function sendSms(to, body) {
  if (!client || !env.twilio.phoneNumber) {
    console.log(`[sms:mock] → ${to}: ${body}`);
    return { mocked: true };
  }

  try {
    const message = await client.messages.create({
      from: env.twilio.phoneNumber,
      to,
      body,
    });
    return { sid: message.sid };
  } catch (err) {
    console.error(`[sms] Failed to send to ${to}:`, err.message);
    throw err;
  }
}

export function reminderMessage(medicineName, dosage) {
  const dose = dosage ? ` ${dosage}` : '';
  return `Reminder: Take ${medicineName}${dose} now. - Rural Health Connect`;
}

export function appointmentConfirmationMessage({ doctorName, date, timeSlot }) {
  return `Your appointment with Dr. ${doctorName} on ${date} at ${timeSlot} is confirmed. - Rural Health Connect`;
}
