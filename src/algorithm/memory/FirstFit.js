// First Fit Memory Allocation Algorithm
export class FirstFit {
  constructor(memorySize) {
    this.memorySize = memorySize;
    this.memory = new Array(memorySize).fill(null); // null means free
    this.allocations = new Map(); // processId -> {start, size}
  }

  allocate(processId, size) {
    if (this.allocations.has(processId)) {
      return { success: false, message: "Process already has allocated memory" };
    }

    let start = -1;
    let currentRun = 0;
    
    // Find first fit
    for (let i = 0; i < this.memory.length; i++) {
      if (this.memory[i] === null) {
        if (currentRun === 0) start = i;
        currentRun++;
        
        if (currentRun === size) {
          // Found a fit
          for (let j = start; j < start + size; j++) {
            this.memory[j] = processId;
          }
          this.allocations.set(processId, { start, size });
          return { 
            success: true, 
            message: `Allocated ${size} units to process ${processId} at position ${start}`,
            start,
            allocatedSize: size,
            fragmentation: this.calculateFragmentation()
          };
        }
      } else {
        currentRun = 0;
        start = -1;
      }
    }
    
    return { success: false, message: "Not enough contiguous memory available" };
  }

  deallocate(processId) {
    if (!this.allocations.has(processId)) {
      return { success: false, message: "Process not found" };
    }
    
    const allocation = this.allocations.get(processId);
    for (let i = allocation.start; i < allocation.start + allocation.size; i++) {
      this.memory[i] = null;
    }
    this.allocations.delete(processId);
    
    return { 
      success: true, 
      message: `Deallocated memory for process ${processId}`,
      fragmentation: this.calculateFragmentation()
    };
  }

  calculateFragmentation() {
    let largestFreeBlock = 0;
    let currentFreeRun = 0;
    
    for (let i = 0; i < this.memory.length; i++) {
      if (this.memory[i] === null) {
        currentFreeRun++;
        largestFreeBlock = Math.max(largestFreeBlock, currentFreeRun);
      } else {
        currentFreeRun = 0;
      }
    }
    
    return {
      largestFreeBlock,
      freeMemory: this.memory.filter(m => m === null).length,
      fragmentationPercentage: ((this.memory.length - largestFreeBlock) / this.memory.length) * 100
    };
  }

  getMemoryMap() {
    const map = [];
    let currentProcess = null;
    let currentStart = 0;
    
    for (let i = 0; i <= this.memory.length; i++) {
      if (i === this.memory.length || this.memory[i] !== currentProcess) {
        if (currentProcess !== null) {
          map.push({
            processId: currentProcess,
            start: currentStart,
            end: i - 1,
            size: i - currentStart
          });
        } else if (currentStart < i) {
          map.push({
            processId: null,
            start: currentStart,
            end: i - 1,
            size: i - currentStart
          });
        }
        if (i < this.memory.length) {
          currentProcess = this.memory[i];
          currentStart = i;
        }
      }
    }
    
    return map;
  }
}