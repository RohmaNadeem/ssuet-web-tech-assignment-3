// API Base URL - empty string since frontend is served statically by the Express backend
const API_URL = '/api/tasks';

// DOM Elements
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskDescInput = document.getElementById('task-desc');
const taskPriorityInput = document.getElementById('task-priority');
const taskCategoryInput = document.getElementById('task-category');
const taskDateInput = document.getElementById('task-date');
const titleError = document.getElementById('title-error');
const btnSubmitTask = document.getElementById('btn-submit-task');

const countTotalEl = document.getElementById('count-total');
const countPendingEl = document.getElementById('count-pending');
const countCompletedEl = document.getElementById('count-completed');

const tasksContainer = document.getElementById('tasks-container');
const toastNotification = document.getElementById('toast-notification');

const filterButtons = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('task-sort');

// Application State
let tasksState = [];
let currentFilter = 'all'; // all, pending, completed
let currentSort = 'newest'; // newest, priority, date

// ----------------------------------------------------
// Toast Notification System
// ----------------------------------------------------
function showToast(message, type = 'success') {
  toastNotification.textContent = message;
  toastNotification.className = `toast ${type}`;
  toastNotification.classList.remove('hidden');

  // Auto-hide toast after 4 seconds
  setTimeout(() => {
    toastNotification.classList.add('hidden');
  }, 4000);
}

// ----------------------------------------------------
// UI Statistics Counter Updater
// ----------------------------------------------------
function updateStats() {
  const total = tasksState.length;
  const completed = tasksState.filter(t => t.completed).length;
  const pending = total - completed;

  countTotalEl.textContent = total;
  countPendingEl.textContent = pending;
  countCompletedEl.textContent = completed;
}

// ----------------------------------------------------
// Data Sorting and Filtering Logic
// ----------------------------------------------------
function filterAndSortTasks() {
  // 1. Filter tasks
  let filtered = [...tasksState];
  if (currentFilter === 'pending') {
    filtered = filtered.filter(t => !t.completed);
  } else if (currentFilter === 'completed') {
    filtered = filtered.filter(t => t.completed);
  }

  // 2. Sort tasks
  if (currentSort === 'newest') {
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else if (currentSort === 'priority') {
    const priorityWeights = { 'High': 3, 'Medium': 2, 'Low': 1 };
    filtered.sort((a, b) => {
      // Sort High -> Low
      const weightDiff = priorityWeights[b.priority] - priorityWeights[a.priority];
      if (weightDiff !== 0) return weightDiff;
      // Secondary sort: newest first
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  } else if (currentSort === 'date') {
    filtered.sort((a, b) => {
      // Tasks without due date go to the bottom
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  }

  return filtered;
}

// ----------------------------------------------------
// HTML Card Builder & DOM Injection
// ----------------------------------------------------
function renderTasks() {
  const visibleTasks = filterAndSortTasks();

  if (visibleTasks.length === 0) {
    let emptyMsg = "No tasks found.";
    if (currentFilter === 'pending') emptyMsg = "No pending tasks remaining!";
    if (currentFilter === 'completed') emptyMsg = "No tasks have been marked completed yet.";

    tasksContainer.innerHTML = `
      <div class="empty-state">
        <span class="empty-state-icon">📋</span>
        <p>${emptyMsg}</p>
      </div>
    `;
    return;
  }

  tasksContainer.innerHTML = '';
  
  visibleTasks.forEach(task => {
    const card = document.createElement('article');
    card.className = `task-card ${task.completed ? 'completed' : ''}`;
    card.dataset.id = task.id;

    // Formatting date helper
    let dateHTML = '';
    if (task.dueDate) {
      const date = new Date(task.dueDate);
      const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      dateHTML = `
        <span class="task-due" title="Due Date">
          <svg style="width:12px;height:12px;fill:currentColor" viewBox="0 0 24 24">
            <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z"/>
          </svg>
          ${formattedDate}
        </span>
      `;
    }

    card.innerHTML = `
      <div class="task-checkbox-container">
        <input type="checkbox" class="custom-checkbox task-toggle" ${task.completed ? 'checked' : ''} aria-label="Toggle Complete">
      </div>
      <div class="task-details">
        <div class="task-header-row">
          <h3 class="task-title">${escapeHTML(task.title)}</h3>
          <div class="task-actions">
            <button class="btn-delete" aria-label="Delete task">
              <svg viewBox="0 0 24 24">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </button>
          </div>
        </div>
        ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
        <div class="task-meta">
          <span class="badge badge-priority ${task.priority.toLowerCase()}">${task.priority}</span>
          <span class="badge badge-category">${escapeHTML(task.category || 'General')}</span>
          ${dateHTML}
        </div>
      </div>
    `;

    // Event Listener for completion toggle
    const checkbox = card.querySelector('.task-toggle');
    checkbox.addEventListener('change', () => toggleTaskComplete(task.id, checkbox.checked));

    // Event Listener for task deletion
    const deleteBtn = card.querySelector('.btn-delete');
    deleteBtn.addEventListener('click', () => deleteTask(task.id, card));

    tasksContainer.appendChild(card);
  });
}

// Helper: Escape user HTML to prevent XSS injection
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// ----------------------------------------------------
// AJAX Fetch calls
// ----------------------------------------------------

/**
 * Fetch Tasks from API (GET)
 */
async function fetchTasks() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`Server returned error status ${response.status}`);
    }
    tasksState = await response.json();
    updateStats();
    renderTasks();
  } catch (error) {
    console.error('Fetch tasks failed:', error);
    tasksContainer.innerHTML = `
      <div class="empty-state">
        <span class="empty-state-icon">⚠️</span>
        <p>Could not load tasks from database.</p>
        <p style="font-size:0.8rem;color:var(--text-dark)">${error.message}</p>
      </div>
    `;
  }
}

/**
 * Add Task via API (POST)
 */
async function createTask(taskData) {
  // Show button spinner & disable interactions
  btnSubmitTask.disabled = true;
  const btnText = btnSubmitTask.querySelector('.btn-text');
  const btnLoader = btnSubmitTask.querySelector('.btn-loader');
  btnText.textContent = 'Adding...';
  btnLoader.classList.remove('hidden');

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(taskData)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to create task.');
    }

    // Append to local state dynamically and update UI without page reload
    tasksState.unshift(result);
    updateStats();
    renderTasks();
    
    // Reset form
    taskForm.reset();
    showToast('Task added successfully!');
  } catch (error) {
    console.error('Create task failed:', error);
    showToast(error.message || 'Error creating task', 'error');
  } finally {
    // Restore button state
    btnSubmitTask.disabled = false;
    btnText.textContent = 'Add Task';
    btnLoader.classList.add('hidden');
  }
}

/**
 * Delete Task via API (DELETE)
 */
async function deleteTask(taskId, cardElement) {
  try {
    const response = await fetch(`${API_URL}/${taskId}`, {
      method: 'DELETE'
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to delete task.');
    }

    // Dynamic deletion transition (CSS animation triggers first)
    cardElement.classList.add('deleting');
    
    // Wait for the slideOut CSS animation to complete before removing from DOM
    setTimeout(() => {
      tasksState = tasksState.filter(t => t.id !== taskId);
      updateStats();
      renderTasks();
      showToast('Task removed successfully!');
    }, 400);

  } catch (error) {
    console.error('Delete task failed:', error);
    showToast(error.message || 'Error deleting task', 'error');
  }
}

/**
 * Toggle Task Completion via API (PATCH helper)
 */
async function toggleTaskComplete(taskId, isCompleted) {
  try {
    const response = await fetch(`${API_URL}/${taskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ completed: isCompleted })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to update task.');
    }

    // Update local state
    const index = tasksState.findIndex(t => t.id === taskId);
    if (index !== -1) {
      tasksState[index] = result;
    }
    
    updateStats();
    
    // If filtering, we should re-render to reflect items moving in/out of lists
    // Else, just toggle classes for smooth transition
    if (currentFilter !== 'all') {
      // Fade/slide transition looks nicer if delayed slightly
      const card = tasksContainer.querySelector(`[data-id="${taskId}"]`);
      if (card) {
        card.style.opacity = '0';
        card.style.transform = 'translateY(-10px)';
        setTimeout(renderTasks, 200);
      } else {
        renderTasks();
      }
    } else {
      const card = tasksContainer.querySelector(`[data-id="${taskId}"]`);
      if (card) {
        card.classList.toggle('completed', isCompleted);
      }
    }

    showToast(isCompleted ? 'Task marked completed!' : 'Task active again.');
  } catch (error) {
    console.error('Toggle task complete failed:', error);
    showToast(error.message || 'Error updating task', 'error');
    
    // Reset checkbox state
    renderTasks();
  }
}

// ----------------------------------------------------
// Client-Side Input Form Validation
// ----------------------------------------------------
function validateForm() {
  let isValid = true;
  const title = taskTitleInput.value.trim();

  // Basic validation: must be present and >= 3 characters
  if (!title) {
    taskTitleInput.parentElement.classList.add('invalid');
    titleError.textContent = 'Task title is required.';
    isValid = false;
  } else if (title.length < 3) {
    taskTitleInput.parentElement.classList.add('invalid');
    titleError.textContent = 'Title must be at least 3 characters.';
    isValid = false;
  } else {
    taskTitleInput.parentElement.classList.remove('invalid');
    titleError.textContent = '';
  }

  return isValid;
}

// ----------------------------------------------------
// Event Listeners Configuration
// ----------------------------------------------------

// Title input listener to clear error state on type
taskTitleInput.addEventListener('input', () => {
  if (taskTitleInput.value.trim().length >= 3) {
    taskTitleInput.parentElement.classList.remove('invalid');
    titleError.textContent = '';
  }
});

// Form Submit Handler
taskForm.addEventListener('submit', (e) => {
  e.preventDefault();

  if (!validateForm()) return;

  const taskData = {
    title: taskTitleInput.value.trim(),
    description: taskDescInput.value.trim(),
    priority: taskPriorityInput.value,
    category: taskCategoryInput.value.trim() || 'General',
    dueDate: taskDateInput.value || undefined
  };

  createTask(taskData);
});

// Filter Toggle Buttons
filterButtons.forEach(btn => {
  btn.addEventListener('click', (e) => {
    filterButtons.forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    
    currentFilter = e.target.dataset.filter;
    renderTasks();
  });
});

// Sorting Select Menu
sortSelect.addEventListener('change', (e) => {
  currentSort = e.target.value;
  renderTasks();
});

// ----------------------------------------------------
// Initialization Routine
// ----------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  fetchTasks();
});
