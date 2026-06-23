# Rural Health Connect

A full-stack web application to improve healthcare access in rural India — doctor
discovery, appointment booking, AI symptom triage, medicine reminders, and
multilingual support (English / हिंदी / ಕನ್ನಡ).

## Tech Stack

| Layer        | Technology                                   |
| ------------ | -------------------------------------------- |
| Frontend     | React.js + Tailwind CSS + i18next            |
| Backend      | Node.js + Express.js                         |
| Database     | PostgreSQL                                   |
| Auth         | Firebase Auth (Phone OTP) + backend JWT      |
| Maps         | Google Maps API                              |
| AI Triage    | Claude API (`claude-sonnet-4-6`)             |
| Notifications| Twilio SMS + node-cron                       |
| Deployment   | Vercel (client) + Render (server)            |

## Monorepo Layout

```
.
├── client/          React frontend (Vite)
└── server/          Express API + PostgreSQL
```

## Getting Started

### 1. Install dependencies

```bash
npm install            # installs workspaces (client + server)
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
# fill in the values
```

### 3. Set up the database

```bash
createdb rural_health_connect
npm run migrate        # runs server/src/migrations/*.sql
npm run seed           # optional sample data
```

### 4. Run in development

```bash
npm run dev            # runs client (5173) and server (4000) together
```

## Environment Variables

See [`server/.env.example`](server/.env.example) and
[`client/.env.example`](client/.env.example).

## Deployment

- **Client → Vercel:** root `client/`, build `npm run build`, output `dist/`.
- **Server → Render:** root `server/`, start `node src/index.js`, add a cron
  worker for reminders (or keep the in-process `node-cron` job).
# HealthCare
