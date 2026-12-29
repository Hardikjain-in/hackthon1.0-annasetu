// server.js
// -----------------------------------------------------------------------
// Demo backend for AnnaSetu. Node.js + Express, backed by a single
// SQLite database file (see db.js -> data/annasetu.db). This gives the
// frontend real endpoints for:
//   - listing / adding food (Find Food + Donate pages)
//   - OTP-based login (Login modal)
//   - confirming an order (Cart page "Confirm & Get Details")
//   - looking up the users registered on the platform
//
// This is intentionally simple (no auth tokens, no password hashing, no
// real SMS/email) so it's easy to read and run locally. Treat it as a
// starting point, not a production-ready backend.
// -----------------------------------------------------------------------
const express = require('express');
const cors = require('cors');
const {
  getFoods,
  addFood,
  getUserByEmail,
  addUser,
  getAllUsers,
  addOrder,
  getOrdersByEmail
} = require('./db');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// In-memory store of OTPs currently "in flight" (demo only — in a real
// app this would live in something like Redis with an expiry).
const pendingOtps = new Map(); // key: email, value: { otp, phone }

// -------------------------------------------------------------------
// FOODS
// -------------------------------------------------------------------

// GET /api/foods?state=&type=&radius=&search=&fssaiOnly=true
app.get('/api/foods', (req, res) => {
  const { state, type, radius, search, fssaiOnly } = req.query;
  const foods = getFoods({ state, type, radius, search, fssaiOnly: fssaiOnly === 'true' });
  res.json(foods);
});

// POST /api/foods — add a new donated listing (Donate page)
app.post('/api/foods', (req, res) => {
  const body = req.body || {};

  if (!body.dish || !body.type || !body.state || !body.city) {
    return res.status(400).json({ error: 'dish, type, state and city are required' });
  }

  const newFood = addFood(body);
  res.status(201).json(newFood);
});

// -------------------------------------------------------------------
// AUTH (demo OTP flow — no real SMS/email is sent)
// -------------------------------------------------------------------

// POST /api/auth/send-otp  { email, phone }
app.post('/api/auth/send-otp', (req, res) => {
  const { email, phone } = req.body || {};

  if (!email || !phone) {
    return res.status(400).json({ error: 'email and phone are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'invalid email' });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  pendingOtps.set(email, { otp, phone });

  // In production you'd send this via an SMS/email provider instead of
  // returning it in the response.
  console.log(`[DEMO] OTP for ${email}: ${otp}`);
  res.json({ message: 'OTP generated', otp });
});

// POST /api/auth/verify-otp  { email, phone, otp, password }
app.post('/api/auth/verify-otp', (req, res) => {
  const { email, otp, password } = req.body || {};
  const pending = pendingOtps.get(email);

  if (!pending) {
    return res.status(400).json({ error: 'No OTP was requested for this email' });
  }
  if (pending.otp !== otp) {
    return res.status(401).json({ error: 'Invalid OTP' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be 6+ characters' });
  }

  pendingOtps.delete(email);

  // This is where a new row lands in the users table inside
  // data/annasetu.db — that's "the data of the users using the platform".
  let user = getUserByEmail(email);
  if (!user) {
    user = addUser({ email, phone: pending.phone });
  }

  res.json({ message: 'Login successful', user });
});

// GET /api/users — manage/inspect everyone who has signed up
app.get('/api/users', (req, res) => {
  res.json(getAllUsers());
});

// -------------------------------------------------------------------
// ORDERS (this is what actually "authorizes" a confirmation)
// -------------------------------------------------------------------

// POST /api/orders  { user: {email, phone}, items: [...] }
app.post('/api/orders', (req, res) => {
  const { user, items } = req.body || {};

  if (!user || !user.email) {
    return res.status(401).json({ error: 'You must be logged in to confirm an order' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  const order = addOrder({ user, items });
  res.status(201).json(order);
});

// GET /api/orders/:email — see a user's past orders
app.get('/api/orders/:email', (req, res) => {
  res.json(getOrdersByEmail(req.params.email));
});

// -------------------------------------------------------------------
app.get('/', (req, res) => {
  res.json({ status: 'AnnaSetu backend is running', database: 'data/annasetu.db (SQLite)', endpoints: [
    'GET  /api/foods',
    'POST /api/foods',
    'POST /api/auth/send-otp',
    'POST /api/auth/verify-otp',
    'GET  /api/users',
    'POST /api/orders',
    'GET  /api/orders/:email'
  ]});
});

app.listen(PORT, () => {
  console.log(`✅ AnnaSetu backend running at http://localhost:${PORT}`);
});
