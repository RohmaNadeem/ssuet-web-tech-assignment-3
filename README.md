# SSUET Web Technologies Assignment 3: Full-Stack Task Dashboard

This project is a premium, fully-responsive full-stack Task Management Dashboard built for **Sir Syed University of Engineering & Technology (SSUET)**, Department of Computer Science & Information Technology, for the course **Web Technologies (AIT-232T)**.

## Project Structure

The project has been cleanly segregated into frontend assets and backend configurations:

```
Assignment 3/
├── backend/
│   ├── models/
│   │   └── Task.js          # Mongoose Task Schema (persistence schema definition)
│   ├── .env                 # Environment variables (port and MongoDB URI)
│   ├── package.json         # Node.js Express & Mongoose dependencies
│   └── server.js            # Express server (routing, middleware, SPA fallback)
├── frontend/
│   ├── app.js               # Client JavaScript (Fetch AJAX requests, DOM manipulation)
│   ├── index.html           # Dashboard user interface (Semantic HTML5 layout)
│   └── style.css            # Responsive dashboard stylesheet (Grid/Flexbox/CSS Variables)
├── README.md                # Local setup instructions and project details (This file)
└── technical_writeup.md     # 1-page technical breakdown & API checklist
```

---

## Key Features

1. **Frontend Architecture & Interactions (CLO 2):**
   - **Responsive Dashboard:** Structured using CSS Grid (main structure) and Flexbox (cards/header/form). Designed to flow into a single-column layout on mobile viewports using CSS media queries.
   - **Modern Aesthetics:** Rich dark glassmorphic design featuring smooth gradients, backdrop-filters, custom priority badges, checkbox status updates, and interactive transition/scale micro-animations.
   - **Asynchronous AJAX scripting:** Uses the modern client-side `fetch()` API to issue asynchronous `GET`, `POST`, and `DELETE` HTTP requests. The page updates immediately via dynamic DOM manipulation (including slide-out animations upon deletion) without requiring a browser refresh.
   
2. **Backend API & Routing (CLO 2):**
   - Built on Node.js utilizing the Express framework.
   - Restful API routes:
     - `GET /api/tasks` – Retrieves all saved items.
     - `POST /api/tasks` – Validates input data and appends a new task.
     - `DELETE /api/tasks/:id` – Deletes a targeted task by ID.
     - `PATCH /api/tasks/:id` – (Helper endpoint) Toggles the task's completion status.
   - Serve static resources directly: Express hosts the client files at `/` for single-service deployments.

3. **Data Persistence Layer (CLO 2):**
   - Connected to MongoDB database engine via Mongoose.
   - **Zero-Setup Database Fallback:** If a MongoDB server is not running locally, the server automatically boots in **In-Memory fallback mode**. All GET, POST, PATCH, and DELETE operations will function seamlessly on a local array, ensuring the project is fully runnable and testable immediately out of the box.

---

## Local Setup & Run Instructions

### Prerequisites
- Node.js (v18.0.0 or higher recommended)
- Optional: A running instance of MongoDB local server (port 27017) or a MongoDB Atlas Cluster URL.

### 1. Install Dependencies
Open a terminal in the `backend/` folder and run:
```bash
cd backend
npm install
```

### 2. Configure Environment Variables
Inside the `backend/` directory, a `.env` file is prepared. By default, it points to a local MongoDB:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/taskdb
```
To connect to a cloud database, replace the `MONGODB_URI` with your MongoDB Atlas connection string.

### 3. Run the Application
Start the server from the `backend/` directory:
```bash
# Production mode
npm start

# Development mode (with nodemon reload)
npm run dev
```

Open your web browser and navigate to:
```
http://localhost:5000
```
*(The Express server serves the static frontend dashboard directly at the root URL).*

---

## Production Deployment Guide

This repository is structured for single-service containerized deployment.

### Deploying to Railway

1. Create a free account on [Railway](https://railway.app) and sign in using your GitHub account.
2. Click **"New Project"** and select **"Deploy from GitHub repo"**.
3. Choose your repository (e.g., `ssuet-web-tech-assignment-3`).
4. Click **"Configure Decs"** or go to the project settings:
   - **Crucial Setting:** Under **Settings**, set the **Root Directory** to `backend`. (This tells Railway to find `backend/package.json`, install node packages, and run the server from the backend subdirectory while still allowing the server to resolve the frontend files at `../frontend`).
5. Set up the Database (Two options):
   - **Option A (Atlas):** Go to the **Variables** tab and add `MONGODB_URI` set to your MongoDB Atlas connection string.
   - **Option B (Railway Native - Recommended):** Click the **"+" (New)** button in your Railway project canvas, select **"Database"**, and choose **"Add MongoDB"**. Once created, Railway automatically generates a MongoDB service and connects it. You just need to link it by adding a variable `MONGODB_URI` set to `${{MongoDB.MONGODB_URL}}` (or Railway will inject it automatically).
6. Generate Public Domain:
   - Go to the **Settings** tab of your web service, scroll down to the **Networking** section, and click **"Generate Domain"**.
7. Deploy. Railway will build and serve your Express backend and static glassmorphic frontend dashboard live.
