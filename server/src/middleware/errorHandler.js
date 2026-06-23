import { ZodError } from 'zod';
import { ApiError } from '../utils/asyncHandler.js';

export function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }

  // Postgres unique-violation (e.g. double-booked slot, duplicate phone)
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Resource already exists or conflicts with an existing record.' });
  }

  console.error('[error]', err);
  res.status(500).json({ error: 'Internal server error' });
}
