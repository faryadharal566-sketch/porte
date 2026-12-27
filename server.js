require("dotenv").config();

const express = require("express");
const path = require("path");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

let pool = null;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });
}

async function ensureMessagesTable() {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_messages (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(200) NOT NULL,
      subject VARCHAR(160) NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

app.get("/api/health", async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({
        success: false,
        database: "not_configured",
        message: "Add DATABASE_URL in your environment variables."
      });
    }
    await pool.query("SELECT 1");
    res.json({ success: true, database: "connected" });
  } catch (error) {
    console.error("Health check failed:", error.message);
    res.status(503).json({ success: false, database: "disconnected" });
  }
});

app.post("/api/contact", async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({
        success: false,
        message: "The contact database is not configured yet. Please use WhatsApp or LinkedIn."
      });
    }

    const { name, email, subject, message, website } = req.body || {};

    // Hidden honeypot field helps filter basic automated spam.
    if (website) return res.json({ success: true, message: "Message received." });

    const clean = (value, max) => String(value || "").trim().slice(0, max);
    const safeName = clean(name, 100);
    const safeEmail = clean(email, 200);
    const safeSubject = clean(subject, 160);
    const safeMessage = clean(message, 5000);

    if (!safeName || !safeEmail || !safeSubject || !safeMessage) {
      return res.status(400).json({ success: false, message: "Please complete all fields." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }

    await pool.query(
      `INSERT INTO portfolio_messages (name, email, subject, message)
       VALUES ($1, $2, $3, $4)`,
      [safeName, safeEmail, safeSubject, safeMessage]
    );

    res.status(201).json({ success: true, message: "Thanks! Your message has been saved." });
  } catch (error) {
    console.error("Contact form error:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try WhatsApp or LinkedIn." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

async function start() {
  try {
    if (pool) {
      await ensureMessagesTable();
      console.log("Neon database connected; portfolio_messages table is ready.");
    } else {
      console.log("DATABASE_URL not set; contact form will ask visitors to use WhatsApp/LinkedIn.");
    }

    app.listen(PORT, () => {
      console.log(`Faryad Haral portfolio running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database startup error:", error.message);
    console.error("Check DATABASE_URL in your .env / Render environment variables.");
    process.exit(1);
  }
}

start();
