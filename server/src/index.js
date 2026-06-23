import { createApp } from './app.js';
import { env } from './config/env.js';
import { startReminderCron } from './jobs/reminderJob.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`🩺 Rural Health Connect API listening on http://localhost:${env.port}`);

  if (env.enableReminderCron) {
    startReminderCron();
  } else {
    console.log('[reminder] cron disabled via ENABLE_REMINDER_CRON=false');
  }
});
