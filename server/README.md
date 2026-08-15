# BakeryMS Server

This folder contains the Node.js backend for the Bakery Management System. It exposes REST APIs for authentication, inventory, production, transfers, sales, and audit logs.

## Setup

1. Copy `.env.example` to `.env`
2. Set `MONGODB_URI` to your MongoDB connection string (default local: `mongodb://127.0.0.1:27017/bakeryms`)
3. Set `JWT_SECRET` to a secure random value (at least 16 characters)

## Install

```bash
cd server
npm install
```

## Run

```bash
npm run dev
```

## Tests

The integration test suite runs against a separate `bakeryms_test` database and requires a running MongoDB:

```bash
npm test
```

## Docker

Run the API with MongoDB using Docker Compose from the repository root:

```bash
docker compose up --build
```

The API is exposed on `http://localhost:5000`. Set a real `JWT_SECRET` in `docker-compose.yml` before any real deployment.

## Default seeded accounts

The database seed script creates these default users for local development:

- Admin: username `admin`, password `password123`
- Shop A seller: username `shop_one`, password `password123`
- Shop B seller: username `shop_two`, password `password123`

These credentials are only for local seed data. They should be changed or replaced with real accounts before production.

## API

The backend listens on `/api/v1` and implements the contract defined in the repository root `API_DOCUMENTATION.md`.
