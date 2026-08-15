# BakeryMS Server

This folder contains the Node.js backend for the Bakery Management System. It exposes REST APIs for authentication, inventory, production, transfers, sales, and audit logs.

## Setup

1. Copy `.env.example` to `.env`
2. Set `MONGODB_URI` to your MongoDB Atlas connection string
3. Set `JWT_SECRET` to a secure random value

## Install

```bash
cd server
npm install
```

## Run

```bash
npm run dev
```

## Default seeded accounts

The database seed script creates these default users for local development:

- Admin: username `admin`, password `password123`
- Shop A seller: username `shop_one`, password `password123`
- Shop B seller: username `shop_two`, password `password123`

These credentials are only for local seed data. They should be changed or replaced with real accounts before production.

## API

The backend listens on `/api/v1` and implements the contract defined in the repository root `API_DOCUMENTATION.md`.
