import { query } from '../config/db.js';
import { asyncHandler, ApiError } from '../utils/asyncHandler.js';

/** GET /api/admin/stats — high-level platform counts. */
export const getStats = asyncHandler(async (_req, res) => {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*) FROM users)                                AS total_users,
      (SELECT COUNT(*) FROM users WHERE role = 'patient')         AS total_patients,
      (SELECT COUNT(*) FROM doctors)                              AS total_doctors,
      (SELECT COUNT(*) FROM doctors WHERE is_verified = TRUE)     AS verified_doctors,
      (SELECT COUNT(*) FROM doctors WHERE is_verified = FALSE)    AS pending_doctors,
      (SELECT COUNT(*) FROM appointments)                         AS total_appointments,
      (SELECT COUNT(*) FROM appointments WHERE status = 'completed') AS completed_appointments,
      (SELECT COUNT(*) FROM symptom_logs)                         AS total_symptom_checks
  `);
  res.json({ stats: rows[0] });
});

/** GET /api/admin/doctors/pending — unverified doctor registrations. */
export const pendingDoctors = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT d.*, u.name, u.phone, u.created_at AS registered_at
     FROM doctors d JOIN users u ON u.id = d.user_id
     WHERE d.is_verified = FALSE
     ORDER BY u.created_at ASC`
  );
  res.json({ doctors: rows });
});

/** PATCH /api/admin/doctors/:id/verify — approve or reject a doctor. */
export const setDoctorVerification = asyncHandler(async (req, res) => {
  const verify = req.body?.isVerified !== false; // default to approve
  const { rows } = await query(
    'UPDATE doctors SET is_verified = $1 WHERE id = $2 RETURNING *',
    [verify, req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'Doctor not found');
  res.json({ doctor: rows[0] });
});
