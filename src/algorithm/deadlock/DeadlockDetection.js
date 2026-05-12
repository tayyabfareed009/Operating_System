// Deadlock Detection Algorithm
export class DeadlockDetection {
  constructor(available, allocation, request) {
    this.available = [...available];
    this.allocation = allocation.map(row => [...row]);
    this.request = request.map(row => [...row]);
  }

  detect() {
    const work = [...this.available];
    const finish = new Array(this.allocation.length).fill(false);
    const deadlockedProcesses = [];

    // Mark processes with zero allocation as finished
    for (let i = 0; i < this.allocation.length; i++) {
      if (this.allocation[i].every(res => res === 0)) {
        finish[i] = true;
      }
    }

    let found;
    do {
      found = false;
      
      for (let i = 0; i < this.allocation.length; i++) {
        if (!finish[i]) {
          let canAllocate = true;
          
          // Check if request can be satisfied
          for (let j = 0; j < this.request[i].length; j++) {
            if (this.request[i][j] > work[j]) {
              canAllocate = false;
              break;
            }
          }
          
          if (canAllocate) {
            // Release resources
            for (let j = 0; j < work.length; j++) {
              work[j] += this.allocation[i][j];
            }
            finish[i] = true;
            found = true;
          }
        }
      }
    } while (found);

    // Collect deadlocked processes
    for (let i = 0; i < finish.length; i++) {
      if (!finish[i]) {
        deadlockedProcesses.push(i);
      }
    }

    return {
      deadlockDetected: deadlockedProcesses.length > 0,
      deadlockedProcesses,
      message: deadlockedProcesses.length > 0 
        ? `Deadlock detected! Processes ${deadlockedProcesses.join(', ')} are deadlocked.`
        : "No deadlock detected in the system."
    };
  }

  resolveDeadlock() {
    const detection = this.detect();
    
    if (!detection.deadlockDetected) {
      return detection;
    }

    // Resolution strategy: Terminate deadlocked processes one by one
    const resolutionSteps = [];
    const deadlockedCopy = [...detection.deadlockedProcesses];
    
    for (let i = 0; i < deadlockedCopy.length; i++) {
      const processId = deadlockedCopy[i];
      
      // Release all resources held by this process
      for (let j = 0; j < this.allocation[processId].length; j++) {
        this.available[j] += this.allocation[processId][j];
        this.allocation[processId][j] = 0;
        this.request[processId][j] = 0;
      }
      
      resolutionSteps.push({
        action: "terminate",
        processId,
        message: `Process ${processId} terminated and resources released`
      });
      
      // Recheck for deadlock after each termination
      const remainingDeadlock = this.detect();
      if (!remainingDeadlock.deadlockDetected) {
        break;
      }
    }
    
    return {
      deadlockDetected: true,
      resolved: true,
      resolutionSteps,
      message: "Deadlock resolved by terminating processes"
    };
  }
}