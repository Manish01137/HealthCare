import cron from 'node-cron';
import { query } from '../config/db.js';
import { sendSms, reminderMessage } from '../services/twilioService.js';

/**
 * Returns current "HH:MM" in Asia/Kolkata (IST), where reminder_times are stored.
 */
function currentISTTime() {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return fmt.format(new Date()); // e.g. "08:00"
}

function currentISTDate() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(new Date()); // e.g. "2026-06-23"
}

/**
 * Check active reminders whose reminder_times contains the current minute and
 * whose date window is current, then send SMS to each patient.
 */
export async function processDueReminders() {
  const nowTime = currentISTTime();
  const today = currentISTDate();

  const { rows } = await query(
    `SELECT r.*, u.phone
     FROM medicine_reminders r
     JOIN users u ON u.id = r.patient_id
     WHERE r.is_active = TRUE
       AND r.start_date <= $1
       AND (r.end_date IS NULL OR r.end_date >= $1)
       AND r.reminder_times_json @> $2::jsonb`,
    [today, JSON.stringify([nowTime])]
  );

  for (const r of rows) {
    try {
      await sendSms(r.phone, reminderMessage(r.medicine_name, r.dosage));
      console.log(`[reminder] sent ${r.medicine_name} → ${r.phone} at ${nowTime}`);
    } catch (err) {
      console.error(`[reminder] failed for reminder ${r.id}:`, err.message);
    }
  }

  return rows.length;
}

/** Start the every-minute cron job. */
export function startReminderCron() {
  cron.schedule('* * * * *', () => {
    processDueReminders().catch((err) => console.error('[reminder] job error', err.message));
  });
  console.log('[reminder] cron job started (every minute, IST)');
}
