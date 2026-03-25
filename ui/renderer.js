/**
 * Renderer Process
 * Handles UI interactions and communicates with main process via IPC.
 */

const { ipcRenderer } = require('electron');

// DOM Elements
const taskInput = document.getElementById('task-input');
const submitBtn = document.getElementById('submit-btn');
const activeTaskSection = document.getElementById('active-task');
const activeInput = document.getElementById('active-input');
const progressFill = document.getElementById('progress-fill');
const taskMessage = document.getElementById('task-message');
const cancelBtn = document.getElementById('cancel-btn');
const taskList = document.getElementById('task-list');
const statusIndicator = document.getElementById('status-indicator');
const existingLaunchesSection = document.getElementById('existing-launches');
const launchList = document.getElementById('launch-list');
const clearCompletedBtn = document.getElementById('clear-completed');

// State
let currentTaskId = null;
let allTasks = [];

// Initialize
async function init() {
  taskInput.focus();
  
  // Load existing tasks
  const tasks = await ipcRenderer.invoke('tasks:list');
  allTasks = tasks;
  renderTaskList();
  
  // Check for running task
  const running = tasks.find(t => t.status === 'running');
  if (running) {
    showActiveTask(running);
  }
}

// Event Listeners
taskInput.addEventListener('input', () => {
  submitBtn.disabled = !taskInput.value.trim();
});

taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && taskInput.value.trim()) {
    submitTask();
  }
  if (e.key === 'Escape') {
    ipcRenderer.invoke('app:hide');
  }
});

submitBtn.addEventListener('click', submitTask);

cancelBtn.addEventListener('click', async () => {
  if (currentTaskId) {
    await ipcRenderer.invoke('task:cancel', currentTaskId);
    hideActiveTask();
  }
});

clearCompletedBtn.addEventListener('click', () => {
  allTasks = allTasks.filter(t => t.status === 'running');
  renderTaskList();
});

// IPC Event Handlers
ipcRenderer.on('tasks:update', (_event, tasks) => {
  allTasks = tasks;
  renderTaskList();
});

ipcRenderer.on('task:update', (_event, task) => {
  const idx = allTasks.findIndex(t => t.id === task.id);
  if (idx >= 0) {
    allTasks[idx] = task;
  } else {
    allTasks.unshift(task);
  }
  
  if (task.id === currentTaskId) {
    updateActiveTaskUI(task);
  }
  
  renderTaskList();
});

// Functions
async function submitTask() {
  const input = taskInput.value.trim();
  if (!input) return;
  
  const taskId = await ipcRenderer.invoke('task:submit', input);
  currentTaskId = taskId;
  
  taskInput.value = '';
  submitBtn.disabled = true;
  
  showActiveTask({
    id: taskId,
    input,
    status: 'queued',
    createdAt: new Date().toISOString(),
  });
}

function showActiveTask(task) {
  currentTaskId = task.id;
  activeInput.textContent = task.input;
  activeTaskSection.hidden = false;
  updateActiveTaskUI(task);
  updateStatus('running');
}

function updateActiveTaskUI(task) {
  if (task.progress !== undefined) {
    progressFill.style.width = `${task.progress}%`;
  }
  if (task.progressMessage) {
    taskMessage.textContent = task.progressMessage;
  }
  
  if (task.status === 'completed' || task.status === 'failed' || task.status === 'cancelled') {
    setTimeout(() => {
      hideActiveTask();
    }, 1500);
  }
}

function hideActiveTask() {
  activeTaskSection.hidden = true;
  currentTaskId = null;
  progressFill.style.width = '0%';
  taskMessage.textContent = '';
  updateStatus('ready');
}

function renderTaskList() {
  const completedTasks = allTasks.filter(t => t.status !== 'running');
  
  if (completedTasks.length === 0) {
    taskList.innerHTML = '<li class="empty-state">No tasks yet</li>';
    return;
  }
  
  taskList.innerHTML = completedTasks.slice(0, 10).map(task => {
    const statusIcon = getStatusIcon(task.status);
    const time = formatTime(task.completedAt || task.failedAt || task.cancelledAt || task.createdAt);
    
    return `
      <li class="task-item ${task.status}">
        <span class="task-icon">${statusIcon}</span>
        <div class="task-content">
          <span class="task-input-text">${escapeHtml(task.input)}</span>
          <span class="task-meta">${task.status}</span>
        </div>
        <span class="task-time">${time}</span>
      </li>
    `;
  }).join('');
}

function getStatusIcon(status) {
  switch (status) {
    case 'completed': return '✓';
    case 'failed': return '✗';
    case 'cancelled': return '◦';
    default: return '◐';
  }
}

function updateStatus(state) {
  const dot = statusIndicator.querySelector('.status-dot');
  const text = statusIndicator.querySelector('.status-text');
  
  if (state === 'running') {
    dot.style.background = 'var(--accent)';
    text.textContent = 'Running';
  } else {
    dot.style.background = 'var(--success-text)';
    text.textContent = 'Ready';
  }
}

function formatTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  if (diff < 60000) return 'now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Start
init();
