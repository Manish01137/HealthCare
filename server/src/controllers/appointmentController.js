import { z } from 'zod';
import { query, withTransaction } from '../config/db.js';
import { asyncHandler, ApiError } from '../utils/asyncHandler.js';
import { sendSms, appointmentConfirmationMessage } from '../services/twilioService.js';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * GET /api/appointments/availability?doctorId=&date=YYYY-MM-DD
 * Returns the doctor's configured slots for that weekday minus already-booked ones.
 */
export const getAvailability = asyncHandler(async (req, res) => {
  const { doctorId, date } = req.query;
  if (!doctorId || !date) throw new ApiError(400, 'doctorId and date are required');

  const { rows } = await query('SELECT availability_json FROM doctors WHERE id = $1', [doctorId]);
  if (rows.length === 0) throw new ApiError(404, 'Doctor not found');

  const weekday = WEEKDAYS[new Date(date).getDay()];
  const allSlots = rows[0].availability_json?.[weekday] || [];

  const { rows: taken } = await query(
    `SELECT time_slot FROM appointments
     WHERE doctor_id = $1 AND date = $2 AND status <> 'cancelled'`,
    [doctorId, date]
  );
  const takenSet = new Set(taken.map((t) => t.time_slot));

  res.json({
    date,
    weekday,
    slots: allSlots.map((slot) => ({ slot, available: !takenSet.has(slot) })),
  });
});

const bookSchema = z.object({
  doctorId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().min(1),
  notes: z.string().max(500).optional(),
});

/** POST /api/appointments — patient books a slot. */
export const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, notes } = bookSchema.parse(req.body);

  const appointment = await withTransaction(async (client) => {
    // Validate slot is part of the doctor's availability for that weekday.
    const doc = await client.query('SELECT availability_json FROM doctors WHERE id = $1', [doctorId]);
    if (doc.rows.length === 0) throw new ApiError(404, 'Doctor not found');
    const weekday = WEEKDAYS[new Date(date).getDay()];
    const slots = doc.rows[0].availability_json?.[weekday] || [];
    if (!slots.includes(timeSlot)) {
      throw new ApiError(400, 'Selected slot is not offered by this doctor on that day');
    }

    // Unique (doctor_id, date, time_slot) prevents double-booking.
    const inserted = await client.query(
      `INSERT INTO appointments (patient_id, doctor_id, date, time_slot, status, notes)
       VALUES ($1, $2, $3, $4, 'confirmed', $5) RETURNING *`,
      [req.user.id, doctorId, date, timeSlot, notes || null]
    );
    return inserted.rows[0];
  });

  // Fire-and-forget SMS confirmation.
  const { rows } = await query(
    `SELECT u.name AS doctor_name, p.phone AS patient_phone
     FROM doctors d JOIN users u ON u.id = d.user_id
     JOIN users p ON p.id = $1 WHERE d.id = $2`,
    [req.user.id, doctorId]
  );
  if (rows[0]?.patient_phone) {
    sendSms(
      rows[0].patient_phone,
      appointmentConfirmationMessage({ doctorName: rows[0].doctor_name, date, timeSlot })
    ).catch((e) => console.error('[sms] confirmation failed', e.message));
  }

  res.status(201).json({ appointment });
});

/** GET /api/appointments/mine — patient's appointments. */
export const myAppointments = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT a.*, u.name AS doctor_name, d.specialty, d.clinic_address
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     JOIN users u ON u.id = d.user_id
     WHERE a.patient_id = $1
     ORDER BY a.date DESC, a.time_slot DESC`,
    [req.user.id]
  );
  res.json({ appointments: rows });
});

/** GET /api/appointments/doctor — appointments for the logged-in doctor. */
export const doctorAppointments = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT a.*, p.name AS patient_name, p.phone AS patient_phone
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     JOIN users p ON p.id = a.patient_id
     WHERE d.user_id = $1
     ORDER BY a.date DESC, a.time_slot DESC`,
    [req.user.id]
  );
  res.json({ appointments: rows });
});

const statusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
});

/** PATCH /api/appointments/:id/status — doctor or patient updates status. */
export const updateStatus = asyncHandler(async (req, res) => {
  const { status } = statusSchema.parse(req.body);
  const { rows } = await query(
    `UPDATE appointments a SET status = $1
     FROM doctors d
     WHERE a.id = $2
       AND a.doctor_id = d.id
       AND (a.patient_id = $3 OR d.user_id = $3)
     RETURNING a.*`,
    [status, req.params.id, req.user.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'Appointment not found or not yours');
  res.json({ appointment: rows[0] });
});
