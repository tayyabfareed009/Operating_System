// Priority Scheduling (Preemptive) Algorithm
export class PriorityScheduling {
  constructor(processes) {
    this.processes = processes.map(p => ({
      ...p,
      remainingTime: p.burstTime
    }));
  }

  simulate() {
    let currentTime = 0;
    let completed = 0;
    const n = this.processes.length;
    const schedule = [];
    const waitingTime = new Array(n).fill(0);
    const turnaroundTime = new Array(n).fill(0);
    let lastProcess = null;
    let lastStartTime = currentTime;

    while (completed < n) {
      // Get available processes
      const available = this.processes.filter(p => 
        p.arrivalTime <= currentTime && p.remainingTime > 0
      );

      if (available.length === 0) {
        // No process available, jump to next arrival
        const nextArrival = Math.min(...this.processes.filter(p => p.remainingTime > 0).map(p => p.arrivalTime));
        if (lastProcess) {
          // Complete the last quantum for previous process
          if (lastStartTime < currentTime) {
            schedule[schedule.length - 1].finishTime = currentTime;
          }
        }
        currentTime = nextArrival;
        continue;
      }

      // Select process with highest priority (lower number = higher priority)
      available.sort((a, b) => a.priority - b.priority);
      const currentProcess = available[0];
      const processIndex = this.processes.findIndex(p => p.id === currentProcess.id);

      // If process changed, record the switch
      if (!lastProcess || lastProcess.id !== currentProcess.id) {
        if (lastProcess) {
          // Complete previous process's quantum
          schedule[schedule.length - 1].finishTime = currentTime;
        }
        
        schedule.push({
          processId: currentProcess.id,
          startTime: currentTime,
          finishTime: null
        });
        lastProcess = currentProcess;
        lastStartTime = currentTime;
      }

      // Execute for 1 unit time (preemptive)
      currentProcess.remainingTime--;
      currentTime++;

      if (currentProcess.remainingTime === 0) {
        // Process completed
        schedule[schedule.length - 1].finishTime = currentTime;
        completed++;
        turnaroundTime[processIndex] = currentTime - currentProcess.arrivalTime;
        waitingTime[processIndex] = turnaroundTime[processIndex] - currentProcess.burstTime;
        lastProcess = null;
      }
    }

    const totalWaitingTime = waitingTime.reduce((sum, wt) => sum + wt, 0);
    const totalTurnaroundTime = turnaroundTime.reduce((sum, tt) => sum + tt, 0);

    return {
      algorithm: "Priority Scheduling (Preemptive)",
      schedule,
      averageWaitingTime: totalWaitingTime / n,
      averageTurnaroundTime: totalTurnaroundTime / n,
      throughput: n / currentTime
    };
  }
}