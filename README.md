# Chor-Sipahi — Real-Time Multiplayer Game

A complete, production-ready, real-time 4-player **Chor-Sipahi** (Raja, Mantri, Sipahi, Chor) multiplayer web application built with **React.js (Vite + Tailwind CSS)**, **Node.js + Express.js**, **MongoDB (Mongoose)**, and **Socket.IO**.

---

## Features

- **Secure Authentication**: Registration with unique username validation, bcryptjs password hashing, JWT authentication, persistent sessions across browser refreshes, and protected routes.
- **Live Presence & Search**: Real-time online/offline status powered by authenticated Socket.IO connections (supports multiple tabs per user) and player search by unique username.
- **Real-Time Invitations**: Direct room invitations with a **30-second expiry countdown**, real-time delivery, accept/reject handling, duplicate prevention, self-invite prevention, and room-full validation.
- **4-Player Room Management**: Unique room codes, slot reservation, ready indicators, reconnection support, host cancel option, and explicit **Position #3 Starter rule**:
  - The host creates the room (Position 0).
  - The player invited at **Position #3** is assigned as the **Game Starter**.
  - Only the Position #3 starter can start the game, and only when all 4 players have joined.
  - If the starter disconnects, start permission is **never** silently transferred — the room waits for reconnection or lets the host cancel.
- **Fair Server-Side Chor-Sipahi Gameplay**:
  - Cryptographically shuffled unique role assignment (`Raja`, `Mantri`, `Sipahi`, `Chor`) on the backend.
  - Strict secret-role protection: REST responses and Socket.IO broadcasts **never** reveal other players' secret roles before the result phase.
  - Interactive 3D card-flipping **Parchi Selection** UI.
  - Automatic Mantri identification after all 4 parchis are opened.
  - **30-second server-enforced guessing countdown timer** with defined timeout forfeit rule.
  - Atomic duplicate-action and duplicate-scoring prevention (`unique roundKey` index in MongoDB).
- **Scoring, History & Leaderboard**:
  - Configurable backend scoring (`Raja: 100`, `Mantri: 80 / 0`, `Sipahi: 50`, `Chor: 0`).
  - Win/Loss tracking: correct guess -> `MANTRI` side wins (Raja, Mantri, Sipahi win; Chor loses); wrong guess or timeout -> `CHOR` side wins (Chor wins; others lose).
  - Complete match history, player profiles, and global leaderboard persisted in MongoDB.

---

## Project Structure

```text
Game/
├── backend/
│   ├── src/
│   │   ├── config/          # env & MongoDB connection
│   │   ├── constants/       # roles, scoring config, socket event names
│   │   ├── controllers/     # REST API controllers
│   │   ├── middleware/      # JWT auth, validation, rate limits, error handler
│   │   ├── models/          # User, Room, Invitation, GameHistory
│   │   ├── routes/          # Express route modules + /api/health
│   │   ├── services/        # Business logic & scoring engine
│   │   ├── sockets/         # Authenticated Socket.IO handlers
│   │   ├── utils/           # Crypto shuffle, room sanitizer, ApiError/Response
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── e2e.test.js      # Automated 4-player end-to-end test suite
│   ├── .env.example
│   ├── render.yaml
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # common, layout, players, lobby, game, cards
│   │   ├── constants/
│   │   ├── context/         # AuthContext, SocketContext, GameContext
│   │   ├── hooks/
│   │   ├── pages/           # All 13+ responsive pages
│   │   ├── routes/
│   │   ├── services/        # Centralized Axios API modules
│   │   ├── socket/          # Socket.IO client & events
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── netlify.toml
│   ├── vercel.json
│   └── package.json
├── .gitignore
└── README.md
```

---

## Local Development Setup

### Prerequisites
- Node.js >= 18
- A MongoDB connection string (local MongoDB or MongoDB Atlas)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set your real values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/chor-sipahi
JWT_SECRET=your-long-random-secret-key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Start the backend server:

```bash
npm run dev
```

Health check: `http://localhost:5000/api/health`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Verify `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend dev server:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Automated End-to-End Testing

Run the full 4-player backend integration & Socket.IO test suite (spins up a temporary in-memory MongoDB instance via `mongodb-memory-server`):

```bash
cd backend
npm run test:e2e
```

Frontend production build check:

```bash
cd frontend
npm run build
```

---

## REST API Overview

| Group | Method | Endpoint | Description |
| --- | --- | --- | --- |
| Health | `GET` | `/api/health` | Server & DB health status |
| Auth | `POST` | `/api/auth/register` | Register a new unique user |
| Auth | `POST` | `/api/auth/login` | Login and obtain JWT |
| Auth | `GET` | `/api/auth/me` | Fetch authenticated user |
| Users | `GET` | `/api/users/search?q=` | Search players by username |
| Users | `GET` | `/api/users/online` | List currently online players |
| Users | `GET` | `/api/users/profile/:id` | Public player profile & recent games |
| Rooms | `POST` | `/api/rooms` | Create a new 4-player room |
| Rooms | `POST` | `/api/rooms/join` | Join room by code or ID |
| Rooms | `GET` | `/api/rooms/my/active` | Get user's active room |
| Rooms | `GET` | `/api/rooms/:roomId` | Get sanitized room state |
| Rooms | `POST` | `/api/rooms/:roomId/leave` | Leave room |
| Rooms | `POST` | `/api/rooms/:roomId/cancel` | Cancel room (host only) |
| Rooms | `POST` | `/api/rooms/:roomId/ready` | Toggle ready status |
| Invitations | `POST` | `/api/invitations` | Send 30s expiring room invite |
| Invitations | `GET` | `/api/invitations` | List incoming & sent pending invites |
| Invitations | `PATCH` | `/api/invitations/:id/respond` | Accept or reject invitation |
| Games | `POST` | `/api/games/:roomId/start` | Start game (starter #3 only) |
| Games | `POST` | `/api/games/:roomId/open-parchi` | Open secret parchi card |
| Games | `POST` | `/api/games/:roomId/guess` | Submit Mantri's Chor guess |
| Games | `GET` | `/api/games/:roomId/result` | Fetch completed round result |
| Games | `POST` | `/api/games/:roomId/play-again` | Return to lobby for next round |
| Stats | `GET` | `/api/stats/me` | Current user's stats & rank |
| Stats | `GET` | `/api/leaderboard` | Global player leaderboard |
| Stats | `GET` | `/api/history` | Paginated match history |

---

## Deployment Instructions

> **Important**: Socket.IO requires persistent WebSocket connections. Deploy the **backend** to a Node.js host that supports WebSockets (e.g., Render, Railway, Fly.io) — not a static site host.

### Backend (Render)
1. Push repository to GitHub.
2. Create a new **Web Service** on Render pointing to `backend/` (or use `backend/render.yaml`).
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Health Check Path: `/api/health`
6. Set environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://your-frontend-domain.vercel.app` (supports comma-separated multiple origins)

### Frontend (Vercel or Netlify)
1. Import repository in Vercel/Netlify with root directory set to `frontend/`.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. SPA rewrite configs are already included (`vercel.json` and `netlify.toml`).
5. Set environment variables:
   - `VITE_API_URL=https://your-backend-service.onrender.com/api`
   - `VITE_SOCKET_URL=https://your-backend-service.onrender.com`
