/**
 * Task Runner Abstraction
 * 
 * Currently simulates async work with timeouts.
 * Future: This interface will host actual Codex execution.
 */

export interface TaskCallbacks {
  onStart: () => void;
  onProgress: (progress: number, message: string) => void;
  onComplete: (result: any) => void;
  onError: (error: string) => void;
}

export interface TaskExecution {
  id: string;
  cancel: () => void;
}

export class TaskRunner {
  private activeTasks = new Map<string, { cancel: () => void }>();

  /**
   * Execute a task with the given ID and input.
   * Currently simulates work. Future: delegates to Codex or other providers.
   */
  execute(taskId: string, input: string, callbacks: TaskCallbacks): TaskExecution {
    let cancelled = false;
    let timeoutIds: NodeJS.Timeout[] = [];

    const cancel = () => {
      cancelled = true;
      timeoutIds.forEach(id => clearTimeout(id));
      this.activeTasks.delete(taskId);
    };

    this.activeTasks.set(taskId, { cancel });

    // Simulate async work
    const run = async () => {
      try {
        callbacks.onStart();

        // Phase 1: Analysis (0-30%)
        for (let i = 0; i <= 30; i += 10) {
          if (cancelled) return;
          await this.delay(200);
          callbacks.onProgress(i, 'Analyzing task...');
        }

        // Phase 2: Execution (30-80%)
        const workType = this.detectWorkType(input);
        callbacks.onProgress(35, `Running ${workType}...`);
        
        for (let i = 35; i <= 80; i += 15) {
          if (cancelled) return;
          await this.delay(400);
          callbacks.onProgress(i, `Executing ${workType}...`);
        }

        // Phase 3: Finalization (80-100%)
        callbacks.onProgress(90, 'Finalizing...');
        await this.delay(300);
        
        if (cancelled) return;

        const result = this.generateResult(input, workType);
        callbacks.onProgress(100, 'Complete');
        callbacks.onComplete(result);
        
        this.activeTasks.delete(taskId);
      } catch (error) {
        if (!cancelled) {
          callbacks.onError(error instanceof Error ? error.message : String(error));
          this.activeTasks.delete(taskId);
        }
      }
    };

    run();

    return { id: taskId, cancel };
  }

  /**
   * Cancel a running task by ID.
   */
  cancel(taskId: string): boolean {
    const task = this.activeTasks.get(taskId);
    if (task) {
      task.cancel();
      return true;
    }
    return false;
  }

  /**
   * Clean up all active tasks on shutdown.
   */
  cleanup(): void {
    this.activeTasks.forEach((task, id) => {
      console.log(`[runner] Cancelling task ${id} on shutdown`);
      task.cancel();
    });
    this.activeTasks.clear();
  }

  /**
   * Get list of currently active task IDs.
   */
  getActiveTaskIds(): string[] {
    return Array.from(this.activeTasks.keys());
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private detectWorkType(input: string): string {
    const lower = input.toLowerCase();
    if (lower.includes('codex') || lower.includes('code')) return 'code generation';
    if (lower.includes('search') || lower.includes('find')) return 'search';
    if (lower.includes('review') || lower.includes('check')) return 'review';
    if (lower.includes('build') || lower.includes('make')) return 'build';
    return 'task';
  }

  private generateResult(input: string, workType: string): any {
    return {
      workType,
      inputPreview: input.slice(0, 100),
      timestamp: new Date().toISOString(),
      simulated: true,
      note: 'This is simulated output. Future versions will integrate with Codex.',
    };
  }
}
