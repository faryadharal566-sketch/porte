require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(express.json({ limit: '20kb' }));

let pool = null;
let dbReady = false;
if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });
  pool.on('error', (err) => console.error('Unexpected PostgreSQL pool error:', err.message));
}

async function initializeDatabase() {
  if (!pool) {
    console.warn('DATABASE_URL is missing. Portfolio will run, but contact messages will not be saved.');
    return;
  }
  const first = !(await pool.query("SELECT to_regclass('portfolio_inbox') t")).rows[0].t;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_inbox (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      contact VARCHAR(100) NOT NULL DEFAULT '',
      message VARCHAR(1000) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`CREATE TABLE IF NOT EXISTS portfolio_projects (
    id SERIAL PRIMARY KEY, title VARCHAR(80) NOT NULL, description VARCHAR(400) NOT NULL, link VARCHAR(300) NOT NULL DEFAULT '')`);
  // Purane messages sirf pehli baar copy hote hain
  if (first) await pool.query(`INSERT INTO portfolio_inbox (name, contact, message, created_at)
    SELECT left(name,60), left(email,100), left(subject || ': ' || message,1000), created_at FROM portfolio_messages`)
    .catch((e) => console.log('Purane messages nahi mile:', e.message));
  dbReady = true;
  console.log('Neon PostgreSQL connected; portfolio_inbox table is ready.');
}

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many messages. Please try again later.' }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: dbReady ? 'connected' : 'not-connected' });
});

app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const contact = String(req.body?.contact || '').trim();
    const message = String(req.body?.message || '').trim();
    const website = String(req.body?.website || '').trim();

    // Hidden honeypot field: silently accept bot submissions without storing them.
    if (website) return res.status(200).json({ ok: true });
    if (!name || !message) return res.status(400).json({ error: 'Name and message are required.' });
    if (name.length > 60 || contact.length > 100 || message.length > 1000) {
      return res.status(400).json({ error: 'One or more fields are too long.' });
    }
    if (!pool || !dbReady) {
      return res.status(503).json({ error: 'Contact storage is not configured yet. Please use WhatsApp.' });
    }

    await pool.query(
      'INSERT INTO portfolio_inbox (name, contact, message) VALUES ($1, $2, $3)',
      [name, contact, message]
    );
    return res.status(201).json({ ok: true, message: 'Message saved successfully.' });
  } catch (err) {
    console.error('Contact API error:', err.message);
    return res.status(500).json({ error: 'Could not save your message. Please try WhatsApp.' });
  }
});

require('./admin-api')(app, () => (dbReady ? pool : null));

// Sirf yeh files browser ko milti hain
const files = { '/admin': 'admin.html', '/style.css': 'style.css', '/script.js': 'script.js', '/fx.js': 'fx.js', '/faryad.jpg': 'faryad.jpg' };
for (const [url, f] of Object.entries(files)) app.get(url, (_req, res) => res.sendFile(path.join(__dirname, f)));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));

initializeDatabase().catch((err) => {
  dbReady = false;
  console.error('Neon database initialization failed:', err.message);
  console.error('Check DATABASE_URL in Render environment variables.');
});

app.listen(PORT, () => console.log(`Faryad portfolio server running on port ${PORT}`));

async function shutdown() {
  if (pool) await pool.end().catch(() => {});
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
