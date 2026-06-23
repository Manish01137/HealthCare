import { pool, query } from '../config/db.js';

/** Insert a few sample users and verified doctors around Bengaluru/rural Karnataka. */
async function seed() {
  console.log('Seeding sample data…');

  // Admin
  await query(
    `INSERT INTO users (name, phone, role, language_preference)
     VALUES ('Admin', '+910000000000', 'admin', 'en')
     ON CONFLICT (phone) DO NOTHING`
  );

  const sampleDoctors = [
    {
      name: 'Dr. Anjali Rao',
      phone: '+919000000001',
      specialty: 'General Physician',
      qualification: 'MBBS, MD',
      bio: 'Family medicine with 12 years of rural practice.',
      address: 'Primary Health Centre, Ramanagara',
      lat: 12.7217,
      lng: 77.2807,
      availability: {
        monday: ['09:00', '09:30', '10:00', '10:30'],
        wednesday: ['09:00', '09:30', '10:00'],
        friday: ['14:00', '14:30', '15:00'],
      },
    },
    {
      name: 'Dr. Suresh Kumar',
      phone: '+919000000002',
      specialty: 'Pediatrics',
      qualification: 'MBBS, DCH',
      bio: "Children's health specialist serving nearby villages.",
      address: 'Community Clinic, Channapatna',
      lat: 12.6514,
      lng: 77.2066,
      availability: {
        tuesday: ['10:00', '10:30', '11:00'],
        thursday: ['10:00', '10:30', '11:00', '11:30'],
        saturday: ['09:00', '09:30'],
      },
    },
    {
      name: 'Dr. Lakshmi Devi',
      phone: '+919000000003',
      specialty: 'Gynecology',
      qualification: 'MBBS, MS (OBG)',
      bio: "Women's health and maternal care.",
      address: 'Taluk Hospital, Magadi',
      lat: 12.9574,
      lng: 77.2235,
      availability: {
        monday: ['11:00', '11:30', '12:00'],
        thursday: ['15:00', '15:30', '16:00'],
      },
    },
  ];

  for (const d of sampleDoctors) {
    const { rows } = await query(
      `INSERT INTO users (name, phone, role, language_preference)
       VALUES ($1, $2, 'doctor', 'en')
       ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [d.name, d.phone]
    );
    const userId = rows[0].id;
    await query(
      `INSERT INTO doctors
         (user_id, specialty, qualification, bio, clinic_address, lat, lng, is_verified, availability_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, $8)
       ON CONFLICT (user_id) DO UPDATE
         SET specialty = EXCLUDED.specialty,
             is_verified = TRUE,
             availability_json = EXCLUDED.availability_json`,
      [userId, d.specialty, d.qualification, d.bio, d.address, d.lat, d.lng, JSON.stringify(d.availability)]
    );
  }

  console.log(`Seeded ${sampleDoctors.length} doctors + admin.`);
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
