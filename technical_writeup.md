# Technical Process Write-Up & API Checklist
**Course:** Web Technologies (AIT-232T) — Assignment #3  
**Institution:** Sir Syed University of Engineering & Technology  
**Department:** Computer Science & Information Technology  
**Student ID:** 2025S-BAIT-023  
**Instructor:** Khawaja Moinuddin Jamal  

---

## Part 1: Lifecycle of an AJAX Request

When a user interacts with the TaskSphere dashboard to add a task, an asynchronous AJAX (Asynchronous JavaScript and XML) request is initiated. Below is the end-to-end lifecycle of this operation, tracing it from the browser DOM to the MongoDB database and back.

```mermaid
sequenceDiagram
    autonumber
    actor User as User Action
    participant DOM as Browser DOM / JS (app.js)
    participant Server as Express Server (server.js)
    participant Mongoose as Mongoose ODM
    participant DB as MongoDB Atlas

    User->>DOM: Fill Form & Click "Add Task"
    Note over DOM: Prevent Page Reload<br/>Validate Fields (Title len >= 3)
    DOM->>Server: HTTP POST /api/tasks (JSON body) via fetch()
    Note over Server: Express JSON Middleware Parses Body<br/>Server-side Schema Validation
    Server->>Mongoose: Instantiate Task Model & call .save()
    Mongoose->>DB: MongoDB Wire Protocol (insert command)
    DB-->>Mongoose: Acknowledge write and return document + _id
    Mongoose-->>Server: Return resolved document
    Server-->>DOM: Send 201 Created Status + JSON Response
    Note over DOM: Parse Response JSON<br/>Update UI dynamically<br/>Show Success Toast
```

### Trace Details:
1. **Trigger & Client Validation:** The user clicks "Add Task". An event listener catches the `submit` event, runs `event.preventDefault()` to prevent a browser reload, and calls `validateForm()`. If the input is valid, the payload is serialized into a JSON string.
2. **Asynchronous Send:** The client invokes `fetch('/api/tasks', { method: 'POST', body: JSON.stringify(taskData), headers: { 'Content-Type': 'application/json' } })`. This sends a non-blocking asynchronous request.
3. **Routing & Server Validation:** The Express backend receives the payload. The `express.json()` middleware parses the raw body into `req.body`. The server verifies that the task title exists and is at least 3 characters. If validation fails, it immediately returns a `400 Bad Request` JSON response.
4. **Mongoose Mapping:** The backend instantiates a Mongoose task document (`new Task(...)`). Mongoose validates the object properties against the defined Schema types (`String` title, `String` description, `String` priority enum, `Boolean` completion flag, `Date` due date).
5. **Database Persistence:** Mongoose establishes a connection with MongoDB Atlas and issues an `insertOne` command over the MongoDB Wire Protocol. The MongoDB server writes the document to the collection and generates a unique BSON `ObjectId` (e.g. `_id: 6a2d54...`).
6. **HTTP Response:** The database returns the saved document, which Mongoose maps back to a Javascript object. Express runs `res.status(201).json(savedTask)`, serializing the task back into JSON.
7. **Dynamic UI Rendering:** The client-side `fetch()` promise resolves. The Javascript code reads the response, adds the new task to the local array (`tasksState`), updates the statistics counters, inserts a new task card into the DOM using `document.createElement()`, and fires a success toast. All of this happens instantly without reloading the page.

---

## Part 2: Production Deployment Dependencies

Deploying a Node.js/Express application to cloud environments (like Render or Heroku) requires robust dependency configuration and environment management.

### Key Deployment Configurations:
1. **Dynamic Port Binding:** In production, hosting providers assign a dynamic port via environment variables. The server must bind to `process.env.PORT` with a local fallback:
   ```javascript
   const PORT = process.env.PORT || 5000;
   ```
2. **Database Connection String (`MONGODB_URI`):** The MongoDB connection string containing database credentials must never be hardcoded. It is stored as a secret environment variable on the hosting platform and read using:
   ```javascript
   const MONGODB_URI = process.env.MONGODB_URI;
   ```
3. **Engines Declaration:** In `package.json`, declaring the supported Node.js version prevents runtime runtime incompatibilities on cloud environments:
   ```json
   "engines": {
     "node": ">=18.0.0"
   }
   ```
4. **Start Scripts:** Render and Heroku execute the `"start"` script defined in `package.json` to boot the production instance. A development tool like `nodemon` should not be used in production; instead, the standard `node` binary is executed:
   ```json
   "scripts": {
     "start": "node server.js"
   }
   ```
5. **Static File Serving:** To simplify deployment into a single web service, the Express server is configured to serve the frontend static files using `express.static(path.join(__dirname, '../frontend'))`. This avoids setting up separate hosting for frontend and backend, avoiding CORS configuration issues.

---

## Part 3: API Test Case Checklist (Functional Sheet)

The following checklist confirms execution of the REST API test cases completed in the development environment.

| Test Case ID | HTTP Method | Endpoint | Expected Behavior | Actual Behavior | Status |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **TC-001** | `GET` | `/api/tasks` | Returns an empty JSON list `[]` when no tasks exist. | Returned empty array response, HTTP 200 OK | **PASSED** |
| **TC-002** | `POST` | `/api/tasks` | Rejects payload missing title with `400 Bad Request`. | Returned validation error response, HTTP 400 | **PASSED** |
| **TC-003** | `POST` | `/api/tasks` | Creates a task and returns a 201 Created response. | Returned JSON object, generated ID, HTTP 201 | **PASSED** |
| **TC-004** | `GET` | `/api/tasks` | Retrieves task list showing the created task object. | Returned array containing the task object, HTTP 200 | **PASSED** |
| **TC-005** | `DELETE` | `/api/tasks/:id` | Deletes the task by ID and returns a 200 Success status. | Deleted task, returned HTTP 200 and details | **PASSED** |
| **TC-006** | `GET` | `/api/tasks` | Confirms deletion; returns empty JSON list `[]`. | Returned empty response, HTTP 200 OK | **PASSED** |
