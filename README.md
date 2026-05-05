# 🚀 Rolecall — Role-Based Notification System

A modern, full-stack, real-time notification system designed with an elegant, Apple-like user interface. Admins can broadcast notifications instantly to specific user roles via WebSockets.

---

## ✨ Features

- **⚡ Real-Time WebSockets:** Notifications appear instantly without page reloads.
- **👥 Role-Based Dispatching:** Target notifications precisely (e.g., to 'Managers' or 'Editors').
- **🎨 Premium UI:** Crafted with React 19, Tailwind CSS v4, and smooth micro-animations.
- **🔄 Instant User Switching:** Test the platform instantly without logging in.

---

## 🛠 Tech Stack

| Layer        | Technology                      |
| :----------- | :------------------------------ |
| **Frontend** | React 19, Vite, Tailwind CSS v4 |
| **Backend**  | FastAPI (Python 3.10+), Uvicorn |
| **Database** | PostgreSQL                      |
| **ORM**      | SQLAlchemy 2.x                  |

---

## 🚀 Quick Start Guide

### 1️⃣ Database Setup (PostgreSQL)

This project strictly uses **PostgreSQL**. Since you have it installed on your device, follow these simple steps:

1. Open `pgAdmin` or your terminal (`psql -U postgres`).
2. Create a new database:
   ```sql
   CREATE DATABASE notifications_db;
   ```
3. Open the `backend/.env` file and update it with your actual PostgreSQL password. For example, if your password is `admin123`:
   ```env
   DATABASE_URL=postgresql://postgres:admin123@localhost:5432/notifications_db
   ```

### 2️⃣ Backend Setup

Open a terminal and run the following commands:

```bash
cd Rolecall/backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate

# Install dependencies (includes psycopg2-binary for Postgres)
pip install -r requirements.txt

# Start the server (It will automatically seed the database!)
uvicorn main:app --reload
```

\*Backend runs on: **http://localhost:8000\***  
\*API Docs available at: **http://localhost:8000/docs\***

### 3️⃣ Frontend Setup

Open a **second terminal** and run:

```bash
cd Rolecall/frontend
npm install
npm run dev
```

\*Frontend runs on: **http://localhost:5173\***

---

## 🎮 How to Use

1. **Switch to Himel:** Click the top-right profile dropdown and select **Himel (Admin)**.
2. **Send a Notification:** The Admin Panel will appear. Write a message and select target roles.
3. **See the Magic:** Open a new browser tab, switch to another user (e.g., **Mahi (Manager)**), and watch the notification slide in instantly!

---

## 🏗 Pre-Seeded Users

The system automatically populates these users upon first startup:

| Name       | Role    | Access           |
| :--------- | :------ | :--------------- |
| **Himel**  | Admin   | Full Admin Panel |
| **Mahi**   | Manager | View Only        |
| **Arun**   | Editor  | View Only        |
| **Borun**  | Viewer  | View Only        |
| **Dip**    | Support | View Only        |
| **Nayeem** | Manager | View Only        |

---

## 🧠 Assumptions & Design Decisions

1. **Idempotent Seeding:** The backend automatically seeds the database with the required roles and users on startup if they don't already exist. This prevents errors on multiple restarts.
2. **Single WebSocket Connection:** To prevent memory leaks and redundant calls, the system enforces one active WebSocket connection per user. If a user switches accounts in the UI, the previous connection safely disconnects.
3. **User Impersonation:** As per requirements, there is no formal authentication. A simple dropdown at the top navigation acts as an impersonation gateway to switch roles cleanly.
4. **Scalable Recipient Pattern:** Sending a notification creates individual references in a `notification_recipients` join table. This allows users to mark their own notifications as read/unread without affecting others.

---

## 🎥 Demonstration

- **Screen Recording / Deployed Link:** [Insert your video or deployed link here]
  _(Note: Please record a short video of your local environment demonstrating the real-time websocket feature and replace this text with your Google Drive / Loom / YouTube video link before submitting!)_
