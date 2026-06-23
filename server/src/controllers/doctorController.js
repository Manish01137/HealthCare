import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, ApiError } from '../utils/asyncHandler.js';

/** Haversine distance in km between two lat/lng points. */
function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function publicDoctor(row, distance) {
  return {
    id: row.id,
    name: row.name,
    specialty: row.specialty,
    qualification: row.qualification,
    bio: row.bio,
    clinicAddress: row.clinic_address,
    lat: row.lat,
    lng: row.lng,
    profilePhoto: row.profile_photo,
    isVerified: row.is_verified,
    availability: row.availability_json,
    distanceKm: distance != null ? Math.round(distance * 10) / 10 : null,
  };
}

/**
 * GET /api/doctors?specialty=&lat=&lng=&radius=
 * Returns verified doctors, optionally filtered by specialty and distance.
 */
export const listDoctors = asyncHandler(async (req, res) => {
  const { specialty, lat, lng, radius } = req.query;

  const params = [];
  let sql = `
    SELECT d.*, u.name
    FROM doctors d
    JOIN users u ON u.id = d.user_id
    WHERE d.is_verified = TRUE
  `;
  if (specialty) {
    params.push(specialty);
    sql += ` AND d.specialty = $${params.length}`;
  }
  sql += ' ORDER BY u.name ASC';

  const { rows } = await query(sql, params);

  const hasGeo = lat && lng;
  let doctors = rows.map((row) => {
    const distance =
      hasGeo && row.lat != null && row.lng != null
        ? distanceKm(parseFloat(lat), parseFloat(lng), row.lat, row.lng)
        : null;
    return publicDoctor(row, distance);
  });

  if (hasGeo && radius) {
    const max = parseFloat(radius);
    doctors = doctors
      .filter((d) => d.distanceKm != null && d.distanceKm <= max)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  res.json({ doctors });
});

/** GET /api/doctors/:id */
export const getDoctor = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT d.*, u.name FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.id = $1`,
    [req.params.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'Doctor not found');
  res.json({ doctor: publicDoctor(rows[0]) });
});

const profileSchema = z.object({
  specialty: z.string().min(2).optional(),
  qualification: z.string().optional(),
  bio: z.string().optional(),
  clinicAddress: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  profilePhoto: z.string().url().optional(),
  availability: z.record(z.array(z.string())).optional(),
});

/** PUT /api/doctors/me — doctor updates their own profile/availability. */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const data = profileSchema.parse(req.body);

  const fieldMap = {
    specialty: 'specialty',
    qualification: 'qualification',
    bio: 'bio',
    clinicAddress: 'clinic_address',
    lat: 'lat',
    lng: 'lng',
    profilePhoto: 'profile_photo',
    availability: 'availability_json',
  };

  const sets = [];
  const params = [req.user.id];
  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      params.push(key === 'availability' ? JSON.stringify(data[key]) : data[key]);
      sets.push(`${column} = $${params.length}`);
    }
  }
  if (sets.length === 0) throw new ApiError(400, 'No fields to update');

  const { rows } = await query(
    `UPDATE doctors SET ${sets.join(', ')} WHERE user_id = $1 RETURNING *`,
    params
  );
  if (rows.length === 0) throw new ApiError(404, 'Doctor profile not found');

  const { rows: userRows } = await query('SELECT name FROM users WHERE id = $1', [req.user.id]);
  res.json({ doctor: publicDoctor({ ...rows[0], name: userRows[0]?.name }) });
});
