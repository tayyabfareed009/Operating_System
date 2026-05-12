// First Come First Serve Scheduling Algorithm
export class FCFS {
  constructor(processes) {
    this.processes = [...processes];
    this.results = [];
  }

  simulate() {
    // Sort processes by arrival time
    const sortedProcesses = [...this.processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    
    let currentTime = 0;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    const schedule = [];

    for (let i = 0; i < sortedProcesses.length; i++) {
      const process = sortedProcesses[i];
      
      // If CPU is idle, move time to process arrival
      if (currentTime < process.arrivalTime) {
        currentTime = process.arrivalTime;
      }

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
      currentTime = finishTime;
    }

    return {
      algorithm: "FCFS",
      schedule,
      averageWaitingTime: totalWaitingTime / sortedProcesses.length,
      averageTurnaroundTime: totalTurnaroundTime / sortedProcesses.length,
      throughput: sortedProcesses.length / currentTime
    };
  }
}