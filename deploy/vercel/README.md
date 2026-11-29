# Vercel front door

Echo runs as one Next.js app with SQLite on Render. This Vercel project only forwards every request there, so the app keeps a single shared state. Deploy: `vercel deploy --prod` from this folder.
