import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, ApiError } from '../utils/asyncHandler.js';

const prescriptionSchema = z.object({
  appointmentId: z.string().uuid(),
  medicines: z
    .array(
      z.object({
        name: z.string().min(1),
        dosage: z.string().optional(),
        frequency: z.string().optional(),
        duration: z.string().optional(),
      })
    )
    .min(1),
  instructions: z.string().optional(),
});

/** POST /api/prescriptions — doctor uploads a prescription for an appointment. */
export const createPrescription = asyncHandler(async (req, res) => {
  const data = prescriptionSchema.parse(req.body);

  // Verify the appointment belongs to this doctor.
  const { rows: appt } = await query(
    `SELECT a.id, a.patient_id, a.doctor_id
     FROM appointments a JOIN doctors d ON d.id = a.doctor_id
     WHERE a.id = $1 AND d.user_id = $2`,
    [data.appointmentId, req.user.id]
  );
  if (appt.length === 0) throw new ApiError(404, 'Appointment not found or not yours');

  const { rows } = await query(
    `INSERT INTO prescriptions (appointment_id, doctor_id, patient_id, medicines_json, instructions)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [
      data.appointmentId,
      appt[0].doctor_id,
      appt[0].patient_id,
      JSON.stringify(data.medicines),
      data.instructions || null,
    ]
  );

  // Mark the appointment completed when a prescription is issued.
  await query(`UPDATE appointments SET status = 'completed' WHERE id = $1`, [data.appointmentId]);

  res.status(201).json({ prescription: rows[0] });
});

/** GET /api/prescriptions/mine — patient's prescriptions. */
export const myPrescriptions = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT p.*, u.name AS doctor_name, a.date AS appointment_date
     FROM prescriptions p
     JOIN doctors d ON d.id = p.doctor_id
     JOIN users u ON u.id = d.user_id
     JOIN appointments a ON a.id = p.appointment_id
     WHERE p.patient_id = $1
     ORDER BY p.created_at DESC`,
    [req.user.id]
  );
  res.json({ prescriptions: rows });
});
