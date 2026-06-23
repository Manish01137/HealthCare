import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { runSymptomTriage } from '../services/claudeService.js';

const checkSchema = z.object({
  symptoms: z.array(z.string()).min(1),
  bodyArea: z.string().optional(),
  language: z.enum(['en', 'hi', 'kn']).default('en'),
  age: z.number().int().positive().max(120).optional(),
  sex: z.enum(['male', 'female', 'other']).optional(),
});

/**
 * POST /api/symptoms/check
 * Runs Claude triage and persists the log for the patient's history.
 */
export const checkSymptoms = asyncHandler(async (req, res) => {
  const input = checkSchema.parse(req.body);

  const { aiResponse, urgency } = await runSymptomTriage(input);

  const { rows } = await query(
    `INSERT INTO symptom_logs (patient_id, symptoms_json, ai_response, urgency_level)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [req.user.id, JSON.stringify(input.symptoms), aiResponse, urgency]
  );

  res.json({
    log: rows[0],
    result: { aiResponse, urgency },
  });
});

/** GET /api/symptoms/mine — patient's past symptom checks. */
export const mySymptomLogs = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT * FROM symptom_logs WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [req.user.id]
  );
  res.json({ logs: rows });
});
