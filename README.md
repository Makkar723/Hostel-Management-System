# Hostel Management System

A full-stack web application for managing student hostel applications, room allotments, and waitlists. Built as a portfolio project demonstrating REST API design, relational database modeling, and server-side business rules enforced through MySQL triggers.

## Overview

This system streamlines the hostel allocation workflow for a university or institution. Students apply for accommodation, are placed on gender-matched hostel waitlists, and receive room assignments based on availability and priority. Administrators manage the full lifecycle through a browser-based dashboard.

<!-- ![Dashboard](docs/screenshots/dashboard.png) -->

## Features

- **Hostel applications** — Submit applications with priority; students are auto-assigned to a gender-matched hostel waitlist
- **Room allocation** — Assign a specific room or auto-select one based on gender and capacity
- **Allotment cancellation** — Cancel active assignments with transactional safety
- **Waitlist management** — View ordered waitlists and remove students from the queue
- **Live dashboards** — Student status, allotments, available rooms, and hostel occupancy stats
- **Database-enforced rules** — MySQL triggers validate gender matching, room capacity, duplicate allotments, and sync application/waitlist status
- **Concurrency testing** — CLI scripts to simulate concurrent allocation and waitlist rejection

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, Express |
| Database | MySQL (mysql2 connection pool) |
| Frontend | HTML, CSS, Vanilla JavaScript |
| Config | dotenv, CORS |

## Architecture

```
Browser (public/)  →  Express REST API (server.js)  →  MySQL (hostel_management_db)
                              ↓
                     SQL Triggers (triggers.sql)
```

The Express server exposes REST endpoints for application operations. Core constraints — gender rules, capacity limits, duplicate allotment prevention — are enforced at the database layer via triggers. Write operations use transactions where needed.

**Key entities:** `STUDENT`, `HOSTEL`, `ROOM`, `APPLICATION`, `WAITLIST`, `ALLOTMENT`

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [MySQL](https://dev.mysql.com/downloads/) Server 8.0+

### 1. Clone the repository

```bash
git clone <repository-url>
cd "Hostel Management System"
```

### 2. Set up the database

Run the SQL scripts **in this order** from the repository root:

```bash
mysql -u root -p < create.sql    # Schema: database + tables
mysql -u root -p < index.sql     # Indexes on foreign keys and query columns
mysql -u root -p < data.sql      # Demo seed data (students, hostels, rooms)
```

| File | Purpose |
|------|---------|
| `create.sql` | Creates `hostel_management_db` and all tables with CHECK constraints and foreign keys |
| `index.sql` | Adds indexes for joins, status filters, and admin lookups |
| `data.sql` | Loads sample hostels, rooms, students, applications, allotments, and waitlist entries |

### 3. Configure the application

```bash
cd hostel_management_system
cp .env.example .env
```

Edit `.env` with your local MySQL credentials:

```env
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=hostel_management_db
PORT=3000
```

> **Note:** `.env` is gitignored. Never commit credentials — use `.env.example` as the template.

### 4. Install dependencies and apply triggers

```bash
npm install
node apply_triggers.js
```

### 5. Start the server

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Web dashboard

1. **Apply for Hostel** — Enter a student ID and priority (demo IDs: 1–6)
2. **Allocate Room** — Assign by student ID; optionally specify a room number (e.g. `A101`) or leave blank for auto-assignment
3. **Cancel Allotment** — Cancel an active room assignment by student ID
4. **Reject from Waitlist** — Remove a waiting student from the queue
5. Use the data panel to fetch students, waitlists, allotments, available rooms, and hostel stats

### API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/apply` | Submit hostel application |
| POST | `/allocate` | Assign room to student |
| POST | `/cancel` | Cancel active allotment |
| POST | `/waitlist/remove` | Remove student from waitlist |
| GET | `/students` | List all students with status |
| GET | `/waitlist` | View active waitlist |
| GET | `/allotments` | View current room assignments |
| GET | `/rooms/available` | List rooms with open beds |
| GET | `/hostels/stats` | Hostel occupancy summary |

### Concurrency tests (CLI)

Run from `hostel_management_system/`:

```bash
node concurrent_allocate.js <student_id> <room_no>
node concurrent_reject.js <student_id>
```

### Database utilities

```bash
node repair_db.js    # Fix inconsistent waitlist/application statuses
```

## Project Structure

```
Hostel Management System/
├── README.md
├── .gitignore
├── create.sql                         # Database schema
├── index.sql                          # Index definitions
├── data.sql                           # Seed / demo data
└── hostel_management_system/
    ├── .env.example                   # Environment variable template
    ├── server.js                      # Express API server
    ├── package.json
    ├── triggers.sql                   # MySQL trigger definitions
    ├── apply_triggers.js              # Applies triggers to the database
    ├── concurrent_allocate.js         # Concurrency test: room allocation
    ├── concurrent_reject.js           # Concurrency test: waitlist rejection
    ├── repair_db.js                   # Database repair utility
    └── public/                        # Frontend (served as static files)
        ├── index.html
        ├── app.js
        ├── style.css
        └── logo.png
```

## Future Improvements

- Add user authentication and role-based access (admin vs. student)
- Implement automatic waitlist promotion when a room is cancelled
- Add input validation middleware and structured API error responses
- Write automated integration tests for API endpoints and trigger behavior
- Add screenshots under `docs/screenshots/` and containerize with Docker

## Credits

**Creators & Collaborators**

- Eshaan Makkar
- Aarav Jain
- Medhansh Millind Singh
