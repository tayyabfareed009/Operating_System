// Shortest Job Next (Non-preemptive) Scheduling Algorithm
export class SJN {
  constructor(processes) {
    this.processes = [...processes];
    this.results = [];
  }

  simulate() {
    let currentTime = 0;
    let completed = 0;
    const n = this.processes.length;
    const completedFlag = new Array(n).fill(false);
    const schedule = [];
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;

    let remainingProcesses = [...this.processes];

    while (completed < n) {
      // Find available processes that have arrived
      const available = remainingProcesses.filter(p => p.arrivalTime <= currentTime && !p.completed);
      
      if (available.length === 0) {
        // Jump to next arrival time
        const nextArrival = Math.min(...remainingProcesses.filter(p => !p.completed).map(p => p.arrivalTime));
        currentTime = nextArrival;
        continue;
      }

      // Select process with shortest burst time
      available.sort((a, b) => a.burstTime - b.burstTime);
      const process = available[0];

      const startTime = currentTime;
      const finishTime = startTime + process.burstTime;
      const waitingTime = startTime - process.arrivalTime;
      const turnaroundTime = finishTime - process.arrivalTime;

      schedule.push({
        processId: process.id,
        startTime,
        finishTime,
        waitingTime,
        turnaroundTime
      });

      totalWaitingTime += waitingTime;
      totalTurnaroundTime += turnaroundTime;
      
      process.completed = true;
      completed++;
      currentTime = finishTime;
    }

    return {
      algorithm: "SJN (Non-preemptive)",
      schedule,
      averageWaitingTime: totalWaitingTime / n,
      averageTurnaroundTime: totalTurnaroundTime / n,
      throughput: n / currentTime
    };
  }
}