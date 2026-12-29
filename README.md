# AnnaSetu — Full Setup Guide (Mac)

This project has two parts:

```
annasetu/
├── frontend/
│   └── index.html      ← the whole website (open this in a browser)
└── backend/
    ├── server.js        ← Node.js/Express API
    ├── db.js            ← database logic (creates & queries the .db file)
    ├── package.json
    └── data/
        └── annasetu.db  ← THE single database file — users, foods, orders
```

`data/annasetu.db` is a single SQLite file with three tables inside it:
`users` (everyone who has signed up), `foods` (every listing), and
`orders` (every confirmed order). It's created automatically the first
time you run the backend — you don't need to install a separate
database server.

The frontend works **on its own** with demo data even if the backend
isn't running. Once the backend is running, the frontend automatically
starts talking to it (real login, real order confirmation, real "add
food" that actually shows up).

---

## Step 1 — Install Node.js

1. Go to **https://nodejs.org** and download the **LTS** installer for
   macOS, then run it (Next → Next → Install). This installs both
   `node` and `npm`.
   - Alternative if you use Homebrew: `brew install node`
2. Confirm it worked. Open **Terminal** (Cmd+Space → type "Terminal") and run:
   ```bash
   node -v
   npm -v
   ```
   You should see version numbers (e.g. `v20.x.x`). If you get
   "command not found", close and reopen Terminal, or reinstall Node.

## Step 2 — Get the project onto your Mac

Unzip the project you downloaded from this chat. You should end up with
a folder called `annasetu` (e.g. in your `Downloads` or `Desktop`).

## Step 3 — Install and start the backend

In Terminal:

```bash
cd ~/Downloads/annasetu/backend      # adjust path if it's elsewhere
npm install                          # downloads Express, CORS, and the SQLite driver (one-time)
npm start
```

> `better-sqlite3` (the database driver) compiles a small native module
> during `npm install`. On a fresh Mac this occasionally needs Apple's
> command line developer tools. If `npm install` errors out, run
> `xcode-select --install`, let it finish, then run `npm install` again.

You should see:

```
✅ AnnaSetu backend running at http://localhost:4000
```

Leave this Terminal window open — the backend needs to keep running.
(Optional: `npm run dev` instead of `npm start` auto-restarts the
server whenever you edit a file, using `nodemon`.)

Test it worked by opening this URL in your browser:
`http://localhost:4000/` — you should see a small JSON message
listing the available endpoints.

## Step 4 — Open the frontend

Open a **second** Terminal window/tab (Cmd+T) so the backend keeps
running in the first one, then:

```bash
cd ~/Downloads/annasetu/frontend
open index.html
```

This opens the site directly in your default browser. That's enough
for everything to work, because the page talks to the backend over
`http://localhost:4000`.

> If you ever see the food list not loading, or login/orders silently
> "working offline", it just means the backend Terminal window isn't
> running `npm start` anymore — go back to Step 3.

### Optional: serve the frontend instead of opening the file directly
Some browsers restrict certain features on `file://` pages. If
anything looks off, serve it over a local server instead:
```bash
cd ~/Downloads/annasetu/frontend
npx serve .
```
Then open the URL it prints (usually `http://localhost:3000`).

## Step 5 — Try it out

1. Click **Login**, type any email + phone, click **Send OTP**.
   The OTP is shown to you directly in the toast (and printed in the
   backend Terminal) since this demo doesn't send real SMS/email.
2. Enter the OTP + a password (6+ characters) → you're logged in.
3. Go to **Find Food**, add an item to your cart, go to **Cart**, click
   **Confirm & Get Details** — this now hits the backend, which
   authorizes the order and returns a real pickup time.
4. Go to **Donate**, submit a new listing — it's saved into the `foods`
   table inside `backend/data/annasetu.db` and immediately appears back
   on the **Find Food** page.

---

## Managing your platform's user data

Every person who logs in gets a row in the `users` table inside
`backend/data/annasetu.db`. Two ways to see/manage it:

**Option A — from the browser, no extra tools:**
With the backend running, open `http://localhost:4000/api/users` — it
lists every registered user (id, email, phone, sign-up date) as JSON.

**Option B — open the actual database file:**
1. Download **DB Browser for SQLite** (free): https://sqlitebrowser.org
2. Open it → "Open Database" → pick `backend/data/annasetu.db`
3. Click the **Browse Data** tab and pick the `users`, `foods`, or
   `orders` table from the dropdown — you can view, edit, filter, or
   delete rows directly, right there in the GUI.

(Or, if you're comfortable with the command line: `sqlite3
backend/data/annasetu.db` then `.tables` and `SELECT * FROM users;`.)

Restarting the backend does **not** erase this file — your users, food
listings and orders all persist across restarts.

To upgrade later to a bigger database (MongoDB, PostgreSQL, etc.), you
only need to change `backend/db.js` — every route in `server.js` only
ever calls the functions it exports, so that's the one file where the
swap would happen.

## Changing the backend URL

If you deploy the backend somewhere other than `localhost:4000`, update
this one line near the top of `frontend/index.html`'s `<script>` block:

```js
const API_BASE = 'http://localhost:4000/api';
```

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `npm install` fails | Node not installed correctly | Re-run Step 1, restart Terminal |
| `npm install` fails while building `better-sqlite3` | Missing Apple developer tools | Run `xcode-select --install`, then `npm install` again |
| Site loads but food list is empty | Backend not running | Run `npm start` in `backend/` |
| "Port 4000 already in use" | Another process is using it | `PORT=5000 npm start`, and update `API_BASE` in the frontend to match |
| Login OTP doesn't seem to arrive | This is a demo — no real SMS is sent | The OTP shows in the toast notification and the backend terminal log |
