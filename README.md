# MySQL Messaging Console

Full-stack messaging console built with Next.js, Tailwind, and Node-powered API routes. Compose email or SMS notifications, queue them in MySQL (with an in-memory fallback), and dispatch through Nodemailer or Twilio.

## Highlights

- Email & SMS composer with validation and rich UI
- `POST /api/messages` queues the request, writes to MySQL, and dispatches delivery
- Automatic schema provisioning (`messages` table) on first write
- Graceful fallbacks when MySQL, SMTP, or Twilio credentials are absent
- Activity feed showing the latest delivery attempts and statuses

## Project Layout

```
app/
  src/
    app/              # App router pages & API routes
    lib/              # Database and messaging helpers
  README.md           # Detailed usage & env docs
README.md             # This file
```

## Quick Start

```bash
cd app
npm install
npm run dev
# open http://localhost:3000
```

Set `MYSQL_*`, `SMTP_*`, and/or `TWILIO_*` environment variables to enable the corresponding integrations. Without them the app safely falls back to in-memory storage and console-based message simulation.

## Production Build

```bash
npm run build
npm start
```

## Deployment

Optimized for Vercel. Provide the same environment variables in your project settings and deploy via `vercel deploy`.
