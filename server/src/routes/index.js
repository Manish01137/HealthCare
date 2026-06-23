import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';

import * as auth from '../controllers/authController.js';
import * as doctors from '../controllers/doctorController.js';
import * as appointments from '../controllers/appointmentController.js';
import * as symptoms from '../controllers/symptomController.js';
import * as reminders from '../controllers/reminderController.js';
import * as prescriptions from '../controllers/prescriptionController.js';
import * as admin from '../controllers/adminController.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));

// ── Auth ───────────────────────────────────────────────────
router.post('/auth/session', auth.createSession);
router.post('/auth/onboard', auth.onboard);
router.get('/auth/me', requireAuth, auth.me);

// ── Doctors ────────────────────────────────────────────────
router.get('/doctors', doctors.listDoctors);
router.get('/doctors/:id', doctors.getDoctor);
router.put('/doctors/me', requireAuth, requireRole('doctor'), doctors.updateMyProfile);

// ── Appointments ───────────────────────────────────────────
router.get('/appointments/availability', appointments.getAvailability);
router.post('/appointments', requireAuth, requireRole('patient'), appointments.bookAppointment);
router.get('/appointments/mine', requireAuth, requireRole('patient'), appointments.myAppointments);
router.get('/appointments/doctor', requireAuth, requireRole('doctor'), appointments.doctorAppointments);
router.patch('/appointments/:id/status', requireAuth, appointments.updateStatus);

// ── Symptom checker ────────────────────────────────────────
router.post('/symptoms/check', requireAuth, requireRole('patient'), symptoms.checkSymptoms);
router.get('/symptoms/mine', requireAuth, requireRole('patient'), symptoms.mySymptomLogs);

// ── Medicine reminders ─────────────────────────────────────
router.get('/reminders', requireAuth, requireRole('patient'), reminders.listReminders);
router.post('/reminders', requireAuth, requireRole('patient'), reminders.createReminder);
router.put('/reminders/:id', requireAuth, requireRole('patient'), reminders.updateReminder);
router.delete('/reminders/:id', requireAuth, requireRole('patient'), reminders.deleteReminder);

// ── Prescriptions ──────────────────────────────────────────
router.post('/prescriptions', requireAuth, requireRole('doctor'), prescriptions.createPrescription);
router.get('/prescriptions/mine', requireAuth, requireRole('patient'), prescriptions.myPrescriptions);

// ── Admin ──────────────────────────────────────────────────
router.get('/admin/stats', requireAuth, requireRole('admin'), admin.getStats);
router.get('/admin/doctors/pending', requireAuth, requireRole('admin'), admin.pendingDoctors);
router.patch('/admin/doctors/:id/verify', requireAuth, requireRole('admin'), admin.setDoctorVerification);

export default router;
