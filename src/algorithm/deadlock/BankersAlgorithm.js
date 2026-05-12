// Banker's Algorithm for Deadlock Avoidance
export class BankersAlgorithm {
  constructor(available, max, allocation) {
    this.available = [...available];
    this.max = max.map(row => [...row]);
    this.allocation = allocation.map(row => [...row]);
    this.need = this.calculateNeed();
  }

  calculateNeed() {
    const need = [];
    for (let i = 0; i < this.max.length; i++) {
      need[i] = [];
      for (let j = 0; j < this.max[i].length; j++) {
        need[i][j] = this.max[i][j] - this.allocation[i][j];
      }
    }
    return need;
  }

  isSafe() {
    const work = [...this.available];
    const finish = new Array(this.max.length).fill(false);
    const safeSequence = [];

    while (safeSequence.length < this.max.length) {
      let found = false;
      
      for (let i = 0; i < this.max.length; i++) {
        if (!finish[i]) {
          let canAllocate = true;
          
          // Check if process can be allocated
          for (let j = 0; j < this.need[i].length; j++) {
            if (this.need[i][j] > work[j]) {
              canAllocate = false;
              break;
            }
          }
          
          if (canAllocate) {
            // Add process resources back to work
            for (let j = 0; j < work.length; j++) {
              work[j] += this.allocation[i][j];
            }
            safeSequence.push(i);
            finish[i] = true;
            found = true;
          }
        }
      }
      
      if (!found) {
        return { safe: false, sequence: [] };
      }
    }
    
    return { safe: true, sequence: safeSequence };
  }

  requestResources(processId, request) {
    // Check if request exceeds need
    for (let i = 0; i < request.length; i++) {
      if (request[i] > this.need[processId][i]) {
        return { success: false, message: "Error: Process has exceeded its maximum claim" };
      }
    }
    
    // Check if resources are available
    for (let i = 0; i < request.length; i++) {
      if (request[i] > this.available[i]) {
        return { success: false, message: "Resources not available, process must wait" };
      }
    }
    
    // Pretend to allocate
    const tempAvailable = [...this.available];
    const tempAllocation = this.allocation.map(row => [...row]);
    const tempNeed = this.need.map(row => [...row]);
    
    for (let i = 0; i < request.length; i++) {
      tempAvailable[i] -= request[i];
      tempAllocation[processId][i] += request[i];
      tempNeed[processId][i] -= request[i];
    }
    
    // Check if system would be in safe state
    const temp = new BankersAlgorithm(tempAvailable, this.max, tempAllocation);
    const safety = temp.isSafe();
    
    if (safety.safe) {
      // Actually allocate
      for (let i = 0; i < request.length; i++) {
        this.available[i] -= request[i];
        this.allocation[processId][i] += request[i];
        this.need[processId][i] -= request[i];
      }
      return { success: true, message: "Resources allocated successfully", sequence: safety.sequence };
    } else {
      return { success: false, message: "Allocation would lead to unsafe state" };
    }
  }

  getState() {
    return {
      available: this.available,
      allocation: this.allocation,
      need: this.need,
      max: this.max
    };
  }
}