# duli-bakery-server

Bakery management system: authentication, inventory, production, transfers, sales, expenses, and audit logging.

## Structure

- `server/` — Express + Mongoose REST API
- `client/` — React frontend (maintained in its own git repository)
- `.github/workflows/ci.yml` — runs server integration tests

## Quick start (local)

```bash
cd server
npm install
npm run dev
```

## Deployment on another PC

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for full instructions:
- **Option A (recommended):** Docker — one command, includes MongoDB + API + frontend
- **Option B:** Manual — requires Node.js 18+ and MongoDB 6/7

