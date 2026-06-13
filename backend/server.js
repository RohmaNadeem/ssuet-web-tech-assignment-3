require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const Task = require('./models/Task');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/taskdb';

// In-Memory Database Fallback if MongoDB is not connected
let mockTasks = [];
let dbConnected = false;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Database Connection
mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 5000 // Timeout fast so we can switch to fallback if local db is down
})
  .then(() => {
    console.log('Successfully connected to MongoDB.');
    dbConnected = true;
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    console.log('>> FALLBACK: MongoDB is unavailable. Running task dashboard using in-memory array database.');
    dbConnected = false;
  });

// Track mongoose connection state changes
mongoose.connection.on('connected', () => { dbConnected = true; });
mongoose.connection.on('disconnected', () => { dbConnected = false; });

// API Routes

/**
 * GET /api/tasks
 * Description: Retrieve all tasks, sorted by creation date descending.
 */
app.get('/api/tasks', async (req, res) => {
  try {
    if (dbConnected) {
      const tasks = await Task.find().sort({ createdAt: -1 });
      return res.status(200).json(tasks);
    } else {
      console.log('[API GET] MongoDB not connected. Serving in-memory tasks.');
      const tasks = [...mockTasks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.status(200).json(tasks);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve tasks', message: err.message });
  }
});

/**
 * POST /api/tasks
 * Description: Validate and append a new task object.
 */
app.post('/api/tasks', async (req, res) => {
  try {
    const { title, description, priority, dueDate, category } = req.body;

    // Body Validation
    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Title is required and must be at least 3 characters long.'
      });
    }

    if (priority && !['Low', 'Medium', 'High'].includes(priority)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Priority must be Low, Medium, or High.'
      });
    }

    const taskData = {
      title: title.trim(),
      description: description ? description.trim() : '',
      priority: priority || 'Medium',
      completed: false,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      category: category ? category.trim() : 'General',
      createdAt: new Date()
    };

    if (dbConnected) {
      const newTask = new Task(taskData);
      const savedTask = await newTask.save();
      return res.status(201).json(savedTask);
    } else {
      console.log('[API POST] MongoDB not connected. Appending to in-memory tasks.');
      // Create a mock ObjectId for client consumption
      const mockId = new mongoose.Types.ObjectId().toString();
      const mockSavedTask = {
        id: mockId,
        _id: mockId,
        ...taskData
      };
      mockTasks.push(mockSavedTask);
      return res.status(201).json(mockSavedTask);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create task', message: err.message });
  }
});

/**
 * DELETE /api/tasks/:id
 * Description: Remove a targeted task.
 */
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (dbConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Validation Error', message: 'Invalid task ID format.' });
      }
      const deletedTask = await Task.findByIdAndDelete(id);
      if (!deletedTask) {
        return res.status(404).json({ error: 'Not Found', message: 'Task not found.' });
      }
      return res.status(200).json({ message: 'Task deleted successfully', task: deletedTask });
    } else {
      console.log('[API DELETE] MongoDB not connected. Deleting from in-memory tasks.');
      const index = mockTasks.findIndex(t => t.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Not Found', message: 'Task not found.' });
      }
      const deletedTask = mockTasks.splice(index, 1)[0];
      return res.status(200).json({ message: 'Task deleted successfully', task: deletedTask });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete task', message: err.message });
  }
});

/**
 * PATCH /api/tasks/:id
 * Description: Toggle completion status.
 */
app.patch('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { completed } = req.body;

    if (completed === undefined || typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'Validation Error', message: 'Completed field must be a boolean.' });
    }

    if (dbConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Validation Error', message: 'Invalid task ID format.' });
      }
      const updatedTask = await Task.findByIdAndUpdate(id, { completed }, { new: true });
      if (!updatedTask) {
        return res.status(404).json({ error: 'Not Found', message: 'Task not found.' });
      }
      return res.status(200).json(updatedTask);
    } else {
      console.log('[API PATCH] MongoDB not connected. Updating in-memory task status.');
      const task = mockTasks.find(t => t.id === id);
      if (!task) {
        return res.status(404).json({ error: 'Not Found', message: 'Task not found.' });
      }
      task.completed = completed;
      return res.status(200).json(task);
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update task', message: err.message });
  }
});

// Fallback to index.html for SPA/frontend routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running in production mode on http://localhost:${PORT}`);
});

module.exports = app;
