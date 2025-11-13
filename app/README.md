## Messaging Console

This Next.js + Tailwind web app lets you queue transactional messages in MySQL (or an in-memory fallback) and dispatch them as email or SMS. It is designed for rapid prototyping of notification workflows and deploys cleanly to Vercel.

### Features

- Email and SMS composer with validation
- REST API (`POST /api/messages`) that queues the request, sends the message, and records the delivery status
- MySQL persistence with automatic table creation
- Safe in-memory fallback when database credentials are not configured
- Nodemailer email delivery (SMTP or JSON transport)
- Optional Twilio SMS delivery with automatic simulation if credentials are missing
- Activity log showing recent requests and their status

### Environment Variables

Set the following in `.env.local` (local dev) or your Vercel project configuration:

| Variable | Description |
| --- | --- |
| `MYSQL_HOST`, `MYSQL_PORT` (default 3306), `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` | Enable MySQL persistence |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE` (`true`/`false`), `MAIL_FROM` | Enable real email delivery via Nodemailer |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_MESSAGING_SERVICE_SID` | Enable real SMS delivery via Twilio |

All variables are optional. Missing credentials trigger safe fallbacks:

- Missing MySQL: messages are stored in an ephemeral in-memory queue
- Missing SMTP: Nodemailer uses a JSON transport and logs the payload
- Missing Twilio: SMS requests are logged to the console

### Local Development

```bash
npm install
npm run dev
```

The app is served at [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm start
```

### API Usage

```http
POST /api/messages
Content-Type: application/json

{
  "kind": "email",
  "recipient": "user@example.com",
  "subject": "Welcome!",
  "body": "Thanks for joining our platform."
}
```

Response:

```json
{
  "message": "Message processed successfully",
  "detail": "Email dispatched"
}
```

Use `"kind": "sms"` with a `+`-prefixed phone number to trigger SMS delivery.
