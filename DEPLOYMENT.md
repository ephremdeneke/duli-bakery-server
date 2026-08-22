# Deployment Guide

Deploy BakeryMS on a new PC. Two options: **Docker (recommended)** or **Manual**.

---

## What you need on the other PC

### Option A — Docker deployment (recommended)

| Requirement | Notes |
|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Includes Docker Engine + Compose. Windows: enable WSL2 when prompted. |
| The project folder | Copy the whole `duli-bakery` folder (or `git clone` it) |
| ~4 GB free disk space | For images + MongoDB data |
| Internet connection | Only for first build (downloads base images) |

Nothing else needed — Node.js, nginx, and MongoDB all run inside containers.

### Option B — Manual deployment (no Docker)

| Requirement | Version |
|---|---|
| [Node.js](https://nodejs.org/) | 18+ (20 LTS recommended) |
| [MongoDB Community Server](https://www.mongodb.com/try/download/community) | 6 or 7, running on default port 27017 |

---

## Option A — Deploy with Docker

### 1. Copy the project to the new PC
Copy the entire project folder via USB/network drive, or:
```bash
git clone <your-repo-url> duli-bakery
cd duli-bakery
```

### 2. Start everything
```bash
docker compose up -d --build
```
This builds and starts three containers:
- **mongo** — database (data persists in the `mongo-data` volume)
- **api** — backend on port **5000**
- **client** — frontend on port **8080**

### 3. Seed the database (first time only)
```bash
docker compose exec api npm run seed
```

### 4. Open the app
- App: http://localhost:8080
- API health check: http://localhost:5000/api/v1/health

Other devices on the same Wi-Fi/LAN can open `http://<server-pc-ip>:8080`
(find the IP with `ipconfig` on Windows). No extra configuration is needed —
the frontend calls the API through the built-in nginx proxy.

### Useful commands
```bash
docker compose ps                # status
docker compose logs -f api       # backend logs
docker compose down              # stop (keeps data)
docker compose down -v           # stop AND erase all data
```

### Set a secure JWT secret (production)
Create a `.env` file next to `docker-compose.yml`:
```
JWT_SECRET=any-long-random-string-here
```
Then restart: `docker compose up -d`

---

## Option B — Manual deploy (Node + MongoDB installed locally)

### 1. Start MongoDB
It usually runs automatically as a service after installation. Verify:
```bash
mongosh --eval "db.runCommand({ ping: 1 })"
```

### 2. Backend
```bash
cd server
copy .env.example .env        # Windows (macOS/Linux: cp .env.example .env)
# Edit .env: set MONGODB_URI and JWT_SECRET

npm install
npm run seed                  # load shops, products, users, expenses
npm start                     # serves on http://localhost:5000
```

### 3. Frontend
For testing/development:
```bash
cd client
copy .env.example .env        # already defaults to http://localhost:5000/api/v1
npm install
npm run dev                   # http://localhost:5173
```

For production use:
```bash
cd client
npm run build                 # outputs static files to client/dist
npx serve dist                # or host dist/ with any static file server
```

To reach the API from other devices, set `VITE_API_URL=http://<server-ip>:5000/api/v1`
in `client/.env` **before** running `npm run build`.

---

## Seeded accounts (change before real use!)

| Role | Username | Password | Shop |
|---|---|---|---|
| Admin | `admin` | `password123` | All |
| Seller | `gombora` | `password123` | Gombora |
| Seller | `hospital` | `password123` | Hospital |

> These are created by `npm run seed`. Change passwords after first login,
> and set a strong `JWT_SECRET`.

---

## Data backup

All business data lives in MongoDB.

Docker:
```bash
docker compose exec mongo mongodump --out /data/backup
docker cp <mongo-container-id>:/data/backup ./backup
```

Manual:
```bash
mongodump --out C:\backups\bakeryms
mongorestore C:\backups\bakeryms   # restore later
```

The `server/backup/` folder exists for this purpose.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Port 5000/8080/27017 already in use | Stop the other app, or change the left-side port in `docker-compose.yml` |
| `Cannot connect to MongoDB` | Make sure the mongo container/service is running first |
| Login fails after fresh deploy | Run the seed step (`docker compose exec api npm run seed`) |
| Frontend loads but API calls fail from other devices | Rebuild client so `VITE_API_URL` matches how users access it (Docker setup handles this automatically) |
