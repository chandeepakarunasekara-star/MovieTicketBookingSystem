# Movie Ticket Booking System

A full MERN stack movie ticket booking web application with role based dashboards for customers, receptionists, and admins.

## Features

- Secure authentication with JWT, bcrypt password hashing, account lockout, and role based access control.
- Customer dashboard for browsing movies, selecting shows, booking seats, viewing bookings, and cancelling eligible tickets.
- Receptionist dashboard for counter bookings, check-ins, booking management, and customer lookup.
- Admin dashboard for CRUD management of users, movies, showtimes, bookings, pricing, and reports.
- MongoDB models for users, movies, showtimes, bookings, payments, audit logs, and app settings.
- Security middleware: Helmet, CORS allowlist, rate limiting, Mongo sanitization, HTTP parameter pollution protection, validation, and audit logging.
- Modern responsive React UI with protected routes and advanced dashboard UX.

## Quick Start

1. Install dependencies:

   ```bash
   npm install
   npm run install:all
   ```

2. Copy server env file:

   ```bash
   copy server\.env.example server\.env
   ```

3. Update `server/.env` with your MongoDB connection string and JWT secrets.

4. Seed demo data:

   ```bash
   npm run seed
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

Client: `http://localhost:5173`

API: `http://localhost:5000`

## Demo Accounts

After seeding:

- Admin: `admin@cinemax.local` / `Admin@12345`
- Receptionist: `reception@cinemax.local` / `Reception@12345`
- Customer: `customer@cinemax.local` / `Customer@12345`

## GitHub

The code is ready to push once you create a GitHub repository:

```bash
git init
git add .
git commit -m "Initial MERN movie ticket booking app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```
