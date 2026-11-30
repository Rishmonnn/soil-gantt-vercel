# Soil and Compost Assessor: Gantt chart (Vercel)

Static HTML/CSS/JS plus one serverless function (`api/data.js`) that stores the chart in a Redis database. Edits go live for all viewers immediately.

## Deploy
1. Upload this folder to Vercel (Git repo or `vercel --prod`).
2. In your Vercel project: **Storage** (or Marketplace) > add **Upstash Redis** (free tier) > connect it to the project. This adds the KV_REST_API_URL / KV_REST_API_TOKEN variables.
3. Settings > Environment Variables: add `ADMIN_PASSWORD` (default if unset: `soil2026`).
4. **Redeploy** so the variables take effect.

## Use
- Viewers: read-only. Click **Edit**, enter the password, change anything; it saves to the database automatically.
- **Export** downloads a backup `data.json`; **Import** restores one.
- Until the first save, everyone sees the starting plan in `app.js`.

The password is checked on the server, but this is still lightweight protection (no rate limiting).
