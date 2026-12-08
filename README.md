# Humble Youth Car Wash booking system

Static site in `public/`, Netlify Function in `netlify/functions/api.mjs`, shared logic in `lib/slots.mjs`, data in Netlify Blobs. Independent from any other project.

## Deploy
1. Push to GitHub, then in Netlify choose "Import from Git" (build command empty, publish dir `public`).
2. Set environment variables: `ADMIN_PASSWORD`, `SESSION_SECRET` (long random string). Optional: `RESEND_API_KEY`, `NOTIFY_EMAIL`, `FROM_EMAIL`.
3. Open `/admin.html`, log in, go to Setup: add services, prices, hours. Nothing is bookable until hours and services are set.

## Notes
- One wash at a time: each booking blocks its time range. Slots are claimed atomically with Blobs conditional writes, so two customers cannot take the same time.
- Times use the Aruba time zone (America/Aruba).
- Run `npm test` for the availability tests.
- If you already have a homepage, merge the booking section from `public/index.html` into it.
