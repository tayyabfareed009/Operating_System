// Round Robin Scheduling Algorithm
export class RoundRobin {
  constructor(processes, timeQuantum) {
    this.processes = processes.map(p => ({
      ...p,
      remainingTime: p.burstTime
    }));
    this.timeQuantum = timeQuantum;
  }

  simulate() {
    const queue = [];
    let currentTime = 0;
    let schedule = [];
    let completed = 0;
    const n = this.processes.length;
    const waitingTime = new Array(n).fill(0);
    const turnaroundTime = new Array(n).fill(0);
    const lastExecutionTime = new Array(n).fill(0);
    
    // Sort by arrival time initially
    let processes = [...this.processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    let index = 0;
    
    // Add first process
    if (processes.length > 0) {
      queue.push(processes[0]);
      index = 1;
    }

    while (completed < n) {
      if (queue.length === 0) {
        // No process in queue, jump to next arrival
        if (index < n) {
          currentTime = processes[index].arrivalTime;
          queue.push(processes[index]);
          index++;
        }
        continue;
      }

      const currentProcess = queue.shift();
      const processIndex = this.processes.findIndex(p => p.id === currentProcess.id);
      
      // Calculate execution time for this quantum
      const executionTime = Math.min(this.timeQuantum, currentProcess.remainingTime);
      
      schedule.push({
        processId: currentProcess.id,
        startTime: currentTime,
        finishTime: currentTime + executionTime,
        quantumUsed: executionTime
      });

      currentProcess.remainingTime -= executionTime;
      currentTime += executionTime;

      // Add new processes that have arrived during this execution
      while (index < n && processes[index].arrivalTime <= currentTime) {
        queue.push(processes[index]);
        index++;
      }

      if (currentProcess.remainingTime > 0) {
        // Process not finished, add back to queue
        queue.push(currentProcess);
      } else {
        // Process completed
        completed++;
        turnaroundTime[processIndex] = currentTime - currentProcess.arrivalTime;
        waitingTime[processIndex] = turnaroundTime[processIndex] - currentProcess.burstTime;
      }
    }

    const totalWaitingTime = waitingTime.reduce((sum, wt) => sum + wt, 0);
    const totalTurnaroundTime = turnaroundTime.reduce((sum, tt) => sum + tt, 0);

    return {
      algorithm: `Round Robin (Time Quantum: ${this.timeQuantum})`,
      schedule,
      averageWaitingTime: totalWaitingTime / n,
      averageTurnaroundTime: totalTurnaroundTime / n,
      throughput: n / currentTime
    };
  }
}