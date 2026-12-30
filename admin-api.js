const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

module.exports = (app, db) => {
  const pass = process.env.ADMIN_PASSWORD || '';
  const key = crypto.createHash('sha256').update('admin:' + pass + process.env.DATABASE_URL).digest();
  const sign = (exp) => crypto.createHmac('sha256', key).update(String(exp)).digest('hex');
  const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
  const wrap = (fn) => async (req, res) => {
    if (!db()) return res.status(503).json({ error: 'Database connected nahi' });
    try { await fn(req, res, db()); } catch (e) { console.error(e.message); res.status(500).json({ error: 'Server error' }); }
  };
  const auth = (req, res, next) => {
    const [exp, sig] = String(req.headers.authorization || '').split('.');
    if (pass && sig && Number(exp) > Date.now() && same(sig, sign(exp))) return next();
    res.status(401).json({ error: 'Login karein' });
  };
  app.post('/api/admin/login', rateLimit({ windowMs: 900000, limit: 10 }), (req, res) => {
    if (!pass) return res.status(503).json({ error: 'Render mein ADMIN_PASSWORD add karein' });
    if (!same(String(req.body?.password || ''), pass)) return res.status(401).json({ error: 'Password ghalat hai' });
    const exp = Date.now() + 8 * 3600000;
    res.json({ token: exp + '.' + sign(exp) });
  });
  app.get('/api/projects', wrap(async (_q, res, p) => res.json((await p.query('SELECT * FROM portfolio_projects ORDER BY id')).rows)));
  app.get('/api/admin/messages', auth, wrap(async (_q, res, p) => res.json((await p.query('SELECT * FROM portfolio_inbox ORDER BY created_at DESC LIMIT 200')).rows)));
  app.delete('/api/admin/:type/:id', auth, wrap(async (req, res, p) => {
    const table = { messages: 'portfolio_inbox', projects: 'portfolio_projects' }[req.params.type];
    if (!table || !/^\d+$/.test(req.params.id)) return res.status(400).json({ error: 'Ghalat request' });
    await p.query(`DELETE FROM ${table} WHERE id=$1`, [req.params.id]); res.json({ ok: true });
  }));
  const save = wrap(async (req, res, p) => {
    const [t, d, l] = ['title', 'description', 'link'].map((k) => String(req.body?.[k] || '').trim());
    if (!t || !d || t.length > 80 || d.length > 400 || l.length > 300 || (l && !/^https?:\/\//.test(l))) return res.status(400).json({ error: 'Title, description aur sahi link likhein' });
    if (req.params.id) await p.query('UPDATE portfolio_projects SET title=$1, description=$2, link=$3 WHERE id=$4', [t, d, l, Number(req.params.id) || 0]);
    else await p.query('INSERT INTO portfolio_projects (title, description, link) VALUES ($1,$2,$3)', [t, d, l]);
    res.json({ ok: true });
  });
  app.post('/api/admin/projects', auth, save);
  app.put('/api/admin/projects/:id', auth, save);
};
