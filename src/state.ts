/**
 * State Manager
 * 
 * Preserves compatibility with existing state/runtime structure
 * while adding task tracking for Clibar.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export interface TaskRecord {
  id: string;
  input: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  cancelledAt?: string;
  progress?: number;
  progressMessage?: string;
  result?: any;
  error?: string;
}

export class StateManager {
  private stateDir: string;
  private tasksFile: string;
  private tasks: Map<string, TaskRecord> = new Map();

  constructor() {
    // Use existing state/runtime structure from main repo if available
    const mainRepoState = path.join(__dirname, '..', '..', '..', 'state');
    const localState = path.join(__dirname, '..', 'state');
    
    // Prefer main repo state for compatibility, fallback to local
    this.stateDir = fs.existsSync(mainRepoState) ? mainRepoState : localState;
    this.tasksFile = path.join(this.stateDir, 'clibar-tasks.json');
    
    this.ensureDirs();
    this.loadTasks();
  }

  private ensureDirs(): void {
    if (!fs.existsSync(this.stateDir)) {
      fs.mkdirSync(this.stateDir, { recursive: true });
    }
  }

  private loadTasks(): void {
    try {
      if (fs.existsSync(this.tasksFile)) {
        const data = JSON.parse(fs.readFileSync(this.tasksFile, 'utf-8'));
        this.tasks = new Map(Object.entries(data.tasks || {}));
      }
    } catch (err) {
      console.error('[state] Failed to load tasks:', err);
      this.tasks = new Map();
    }
  }

  private saveTasks(): void {
    try {
      const data = {
        version: '1.0.0',
        updatedAt: new Date().toISOString(),
        tasks: Object.fromEntries(this.tasks),
      };
      fs.writeFileSync(this.tasksFile, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error('[state] Failed to save tasks:', err);
    }
  }

  createTask(record: TaskRecord): void {
    this.tasks.set(record.id, record);
    this.saveTasks();
  }

  updateTask(id: string, updates: Partial<TaskRecord>): void {
    const existing = this.tasks.get(id);
    if (existing) {
      this.tasks.set(id, { ...existing, ...updates });
      this.saveTasks();
    }
  }

  getTask(id: string): TaskRecord | undefined {
    return this.tasks.get(id);
  }

  getAllTasks(): TaskRecord[] {
    return Array.from(this.tasks.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getRunningTasks(): TaskRecord[] {
    return this.getAllTasks().filter(t => t.status === 'running');
  }

  deleteTask(id: string): void {
    this.tasks.delete(id);
    this.saveTasks();
  }

  /**
   * Get path to existing runtime launches for read-only compatibility
   */
  getRuntimeLaunchesPath(): string | null {
    const launchesPath = path.join(this.stateDir, 'runtime', 'launches');
    return fs.existsSync(launchesPath) ? launchesPath : null;
  }

  /**
   * List existing launch records (read-only, for UI display)
   */
  getExistingLaunches(): Array<{id: string, record: any}> {
    const launchesPath = this.getRuntimeLaunchesPath();
    if (!launchesPath) return [];

    const recordsPath = path.join(launchesPath, 'records');
    if (!fs.existsSync(recordsPath)) return [];

    try {
      return fs.readdirSync(recordsPath)
        .filter(f => f.endsWith('.json'))
        .map(f => {
          const id = f.replace('.json', '');
          const content = fs.readFileSync(path.join(recordsPath, f), 'utf-8');
          return { id, record: JSON.parse(content) };
        })
        .sort((a, b) => {
          const aTime = a.record.createdAt || '';
          const bTime = b.record.createdAt || '';
          return bTime.localeCompare(aTime);
        });
    } catch (err) {
      console.error('[state] Failed to read existing launches:', err);
      return [];
    }
  }
}
