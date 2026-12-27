# Faryad Haral Portfolio

A responsive personal portfolio with:
- Your supplied profile photo (`public/profile.jpg`)
- About, skills, projects, process and contact sections
- Animated reveal effects, moving marquee, responsive mobile navigation
- WhatsApp and LinkedIn links
- Contact form saved to Neon PostgreSQL
- Render deployment configuration

## 1. Run locally on Windows

Install Node.js 20 or newer.

Open CMD in this project folder:

```bat
npm install
copy .env.example .env
```

Open `.env` and set your Neon connection string:

```env
DATABASE_URL=postgresql://YOUR_USER:YOUR_PASSWORD@YOUR_HOST/YOUR_DATABASE?sslmode=require
PORT=3000
```

Do not share your `.env` file or publish it to GitHub.

Start:

```bat
npm start
```

Open http://localhost:3000

Health check: http://localhost:3000/api/health

The server automatically creates the `portfolio_messages` table in Neon when it starts. Contact form submissions are stored in that table.

## 2. Deploy to Render

1. Extract this ZIP.
2. Create a new GitHub repository, for example `faryad-haral-portfolio`.
3. Upload the contents of this folder to the repository root. Make sure `package.json`, `server.js`, `render.yaml`, and `public/` are at the root.
4. Open https://render.com and sign in.
5. Choose **New + → Web Service**, then connect your GitHub repository.
6. Use these settings:
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
7. In Render → your service → **Environment**, add:
   - Key: `DATABASE_URL`
   - Value: your Neon PostgreSQL connection string
8. Click **Deploy** and wait for the build to finish.
9. Open the `onrender.com` URL shown by Render.
10. Visit `/api/health` on that URL. It should return `{"success":true,"database":"connected"}`.

Render may ask you to add a payment method or choose a plan depending on its current policies. Free services, where available, can sleep after inactivity and take a little time to wake up.

## 3. Neon database

Use the Neon project you already created for Punjab Pizza if you want, but it is cleaner to create a separate database or Neon project for the portfolio. Use its connection string as Render's `DATABASE_URL`.

The app creates this table automatically:

`portfolio_messages`

Columns: `id`, `name`, `email`, `subject`, `message`, `created_at`.

To view messages, open Neon SQL Editor and run:

```sql
SELECT id, name, email, subject, message, created_at
FROM portfolio_messages
ORDER BY created_at DESC;
```

## 4. Important notes

- Do not put the database password in frontend files.
- Never upload `.env` to GitHub. `.gitignore` already excludes it.
- The contact form stores messages in Neon; it does not send email notifications.
- WhatsApp opens a chat to the number supplied by you: +92 342 1007140.
- LinkedIn button uses the profile URL supplied by you.
- Update the project descriptions/statuses in `public/index.html` as your projects progress.
