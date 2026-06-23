import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, ApiError } from '../utils/asyncHandler.js';

const reminderSchema = z.object({
  medicineName: z.string().min(1),
  dosage: z.string().optional(),
  frequency: z.string().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  // 24h times like "08:00", "20:30"
  reminderTimes: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1),
  isActive: z.boolean().default(true),
});

/** GET /api/reminders — patient's reminders. */
export const listReminders = asyncHandler(async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM medicine_reminders WHERE patient_id = $1 ORDER BY created_at DESC',
    [req.user.id]
  );
  res.json({ reminders: rows });
});

/** POST /api/reminders */
export const createReminder = asyncHandler(async (req, res) => {
  const data = reminderSchema.parse(req.body);
  const { rows } = await query(
    `INSERT INTO medicine_reminders
       (patient_id, medicine_name, dosage, frequency, start_date, end_date, reminder_times_json, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      req.user.id,
      data.medicineName,
      data.dosage || null,
      data.frequency || null,
      data.startDate,
      data.endDate || null,
      JSON.stringify(data.reminderTimes),
      data.isActive,
    ]
  );
  res.status(201).json({ reminder: rows[0] });
});

/** PUT /api/reminders/:id */
export const updateReminder = asyncHandler(async (req, res) => {
  const data = reminderSchema.partial().parse(req.body);

  const fieldMap = {
    medicineName: 'medicine_name',
    dosage: 'dosage',
    frequency: 'frequency',
    startDate: 'start_date',
    endDate: 'end_date',
    reminderTimes: 'reminder_times_json',
    isActive: 'is_active',
  };

  const sets = [];
  const params = [req.params.id, req.user.id];
  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      params.push(key === 'reminderTimes' ? JSON.stringify(data[key]) : data[key]);
      sets.push(`${column} = $${params.length}`);
    }
  }
  if (sets.length === 0) throw new ApiError(400, 'No fields to update');

  const { rows } = await query(
    `UPDATE medicine_reminders SET ${sets.join(', ')}
     WHERE id = $1 AND patient_id = $2 RETURNING *`,
    params
  );
  if (rows.length === 0) throw new ApiError(404, 'Reminder not found');
  res.json({ reminder: rows[0] });
});

/** DELETE /api/reminders/:id */
export const deleteReminder = asyncHandler(async (req, res) => {
  const { rowCount } = await query(
    'DELETE FROM medicine_reminders WHERE id = $1 AND patient_id = $2',
    [req.params.id, req.user.id]
  );
  if (rowCount === 0) throw new ApiError(404, 'Reminder not found');
  res.status(204).end();
});
