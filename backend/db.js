// db.js
// -----------------------------------------------------------------------
// ONE single database file for the whole app: data/annasetu.db (SQLite).
// It holds three tables — users, foods, orders — so all of your
// platform's data (everyone who has signed up, every food listing,
// every confirmed order) lives in that one file.
//
// You can open data/annasetu.db anytime to look at / manage the data
// directly, using a free GUI tool like "DB Browser for SQLite"
// (https://sqlitebrowser.org) or the sqlite3 command line.
//
// Every route in server.js only talks to the functions exported below —
// so if you ever outgrow SQLite, this is the only file you'd need to
// change.
// -----------------------------------------------------------------------
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'annasetu.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// ---------------------------------------------------------------------
// SCHEMA — created automatically the first time the app runs
// ---------------------------------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    email      TEXT UNIQUE NOT NULL,
    phone      TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS foods (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    dish       TEXT NOT NULL,
    type       TEXT NOT NULL,
    emoji      TEXT,
    state      TEXT NOT NULL,
    city       TEXT NOT NULL,
    distance   REAL DEFAULT 1.0,
    available  TEXT,
    fssai      INTEGER DEFAULT 0,
    quantity   INTEGER DEFAULT 1,
    cuisine    TEXT,
    phone      TEXT,
    details    TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email     TEXT NOT NULL,
    items_json     TEXT NOT NULL,
    pickup_time    TEXT,
    meeting_point  TEXT,
    authorized     INTEGER DEFAULT 1,
    created_at     TEXT NOT NULL
  );
`);

// ---------------------------------------------------------------------
// One-time seed data, only inserted the very first time the .db file
// is created (i.e. the foods table is empty). Donations added later
// through the app are real INSERTs, not part of this list.
// ---------------------------------------------------------------------
const SEED_FOODS = [
  { name: 'Hotel Maharaja', dish: 'Dal Bati Churma', type: 'veg', emoji: '🍲', state: 'rajasthan', city: 'Jaipur', distance: 2.3, available: '19:30', fssai: true, quantity: 8, cuisine: 'Indian' },
  { name: 'Rajasthani Kitchen', dish: 'Gatte Ki Sabzi', type: 'veg', emoji: '🥘', state: 'rajasthan', city: 'Jaipur', distance: 3.1, available: '20:00', fssai: true, quantity: 6, cuisine: 'Indian' },
  { name: 'Laxmi Restaurant', dish: 'Marwari Mutton Curry', type: 'non-veg', emoji: '🍗', state: 'rajasthan', city: 'Jodhpur', distance: 4.2, available: '20:30', fssai: true, quantity: 10, cuisine: 'Indian' },
  { name: 'Fresh Veggie Depot', dish: 'Seasonal Vegetables', type: 'veg', emoji: '🥬', state: 'rajasthan', city: 'Udaipur', distance: 5.1, available: '18:00', fssai: false, quantity: 15, cuisine: 'Continental' },
  { name: 'Delhi Dhaba', dish: 'Butter Chicken', type: 'non-veg', emoji: '🍛', state: 'delhi', city: 'South Delhi', distance: 1.8, available: '21:00', fssai: true, quantity: 12, cuisine: 'Indian' },
  { name: 'Samosa Stall', dish: 'Mixed Samosa', type: 'veg', emoji: '🥟', state: 'delhi', city: 'Central Delhi', distance: 2.5, available: '17:00', fssai: false, quantity: 20, cuisine: 'Indian' },
  { name: 'Premium Catering', dish: 'Biryani Mix', type: 'veg', emoji: '🍚', state: 'delhi', city: 'North Delhi', distance: 3.2, available: '20:00', fssai: true, quantity: 8, cuisine: 'Indian' },
  { name: 'Misal House', dish: 'Misal Pav', type: 'veg', emoji: '🥘', state: 'maharashtra', city: 'Pune', distance: 2.9, available: '19:00', fssai: true, quantity: 14, cuisine: 'Indian' },
  { name: 'Tandoori Palace', dish: 'Tandoori Chicken', type: 'non-veg', emoji: '🍗', state: 'maharashtra', city: 'Mumbai', distance: 4.5, available: '21:30', fssai: true, quantity: 10, cuisine: 'Indian' },
  { name: 'Dosa King', dish: 'Masala Dosa', type: 'veg', emoji: '🥘', state: 'karnataka', city: 'Bangalore', distance: 3.0, available: '18:30', fssai: true, quantity: 16, cuisine: 'South Indian' },
  { name: 'Idli Express', dish: 'Idli Sambar', type: 'veg', emoji: '🍚', state: 'karnataka', city: 'Bangalore', distance: 4.2, available: '19:00', fssai: false, quantity: 12, cuisine: 'South Indian' },
  { name: 'Tamil Kitchen', dish: 'Chettinad Chicken', type: 'non-veg', emoji: '🍗', state: 'tamil-nadu', city: 'Chennai', distance: 2.8, available: '20:30', fssai: true, quantity: 8, cuisine: 'South Indian' },
  { name: 'Kolkata Biryani', dish: 'Kolkata Biryani', type: 'non-veg', emoji: '🍚', state: 'westbengal', city: 'Kolkata', distance: 3.6, available: '20:00', fssai: true, quantity: 10, cuisine: 'Bengali' }
];

const foodCount = db.prepare('SELECT COUNT(*) AS c FROM foods').get().c;
if (foodCount === 0) {
  const insert = db.prepare(`
    INSERT INTO foods (name, dish, type, emoji, state, city, distance, available, fssai, quantity, cuisine, phone, details, created_at)
    VALUES (@name, @dish, @type, @emoji, @state, @city, @distance, @available, @fssai, @quantity, @cuisine, @phone, @details, @created_at)
  `);
  const insertMany = db.transaction((rows) => rows.forEach(r => insert.run(r)));
  insertMany(SEED_FOODS.map(f => ({
    ...f,
    fssai: f.fssai ? 1 : 0,
    phone: '',
    details: '',
    created_at: new Date().toISOString()
  })));
}

// ---------------------------------------------------------------------
// FOODS
// ---------------------------------------------------------------------
function rowToFood(row) {
  return { ...row, fssai: !!row.fssai };
}

function getFoods({ state, type, radius, search, fssaiOnly } = {}) {
  let rows = db.prepare('SELECT * FROM foods ORDER BY id DESC').all().map(rowToFood);

  if (state) rows = rows.filter(f => f.state === state);
  if (type) rows = rows.filter(f => f.type === type);
  if (radius) rows = rows.filter(f => f.distance <= parseFloat(radius));
  if (fssaiOnly) rows = rows.filter(f => f.fssai === true);
  if (search) {
    const q = search.toLowerCase();
    rows = rows.filter(f =>
      f.dish.toLowerCase().includes(q) ||
      f.name.toLowerCase().includes(q) ||
      f.cuisine.toLowerCase().includes(q)
    );
  }
  return rows;
}

function addFood(food) {
  const created_at = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO foods (name, dish, type, emoji, state, city, distance, available, fssai, quantity, cuisine, phone, details, created_at)
    VALUES (@name, @dish, @type, @emoji, @state, @city, @distance, @available, @fssai, @quantity, @cuisine, @phone, @details, @created_at)
  `).run({
    name: food.name || 'Anonymous Donor',
    dish: food.dish,
    type: food.type,
    emoji: food.emoji || (food.type === 'veg' ? '🥗' : '🍗'),
    state: food.state,
    city: food.city,
    distance: food.distance ?? 1.0,
    available: food.available || '20:00',
    fssai: food.fssai ? 1 : 0,
    quantity: food.quantity || 1,
    cuisine: food.cuisine || 'Indian',
    phone: food.phone || '',
    details: food.details || '',
    created_at
  });
  return rowToFood(db.prepare('SELECT * FROM foods WHERE id = ?').get(info.lastInsertRowid));
}

// ---------------------------------------------------------------------
// USERS — this is "the data of the users using your platform"
// ---------------------------------------------------------------------
function getUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function addUser({ email, phone }) {
  const created_at = new Date().toISOString();
  const info = db.prepare('INSERT INTO users (email, phone, created_at) VALUES (?, ?, ?)').run(email, phone, created_at);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
}

function getAllUsers() {
  return db.prepare('SELECT id, email, phone, created_at FROM users ORDER BY id DESC').all();
}

// ---------------------------------------------------------------------
// ORDERS
// ---------------------------------------------------------------------
function addOrder({ user, items }) {
  const pickupTime = new Date(Date.now() + 45 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const meetingPoint = 'Midway Location (28.5, 77.3)';
  const created_at = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO orders (user_email, items_json, pickup_time, meeting_point, authorized, created_at)
    VALUES (?, ?, ?, ?, 1, ?)
  `).run(user.email, JSON.stringify(items), pickupTime, meetingPoint, created_at);

  return {
    id: info.lastInsertRowid,
    user,
    items,
    pickupTime,
    meetingPoint,
    authorized: true,
    createdAt: created_at
  };
}

function getOrdersByEmail(email) {
  return db.prepare('SELECT * FROM orders WHERE user_email = ? ORDER BY id DESC').all(email).map(r => ({
    id: r.id,
    user: { email: r.user_email },
    items: JSON.parse(r.items_json),
    pickupTime: r.pickup_time,
    meetingPoint: r.meeting_point,
    authorized: !!r.authorized,
    createdAt: r.created_at
  }));
}

module.exports = {
  db,
  getFoods,
  addFood,
  getUserByEmail,
  addUser,
  getAllUsers,
  addOrder,
  getOrdersByEmail
};
