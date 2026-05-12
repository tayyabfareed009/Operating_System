// Best Fit Memory Allocation Algorithm
export class BestFit {
  constructor(memorySize) {
    this.memorySize = memorySize;
    this.memory = new Array(memorySize).fill(null);
    this.allocations = new Map();
  }

  allocate(processId, size) {
    if (this.allocations.has(processId)) {
      return { success: false, message: "Process already has allocated memory" };
    }

    // Find all free blocks
    const freeBlocks = [];
    let start = -1;
    let currentRun = 0;
    
    for (let i = 0; i <= this.memory.length; i++) {
      if (i < this.memory.length && this.memory[i] === null) {
        if (currentRun === 0) start = i;
        currentRun++;
      } else {
        if (currentRun > 0) {
          freeBlocks.push({ start, size: currentRun });
          currentRun = 0;
          start = -1;
        }
      }
    }
    
    // Find the best fit (smallest block that can accommodate the request)
    let bestFit = null;
    for (const block of freeBlocks) {
      if (block.size >= size) {
        if (!bestFit || block.size < bestFit.size) {
          bestFit = block;
        }
      }
    }
    
    if (!bestFit) {
      return { success: false, message: "No suitable memory block found" };
    }
    
    // Allocate memory
    for (let i = bestFit.start; i < bestFit.start + size; i++) {
      this.memory[i] = processId;
    }
    
    this.allocations.set(processId, { start: bestFit.start, size });
    
    return { 
      success: true, 
      message: `Allocated ${size} units to process ${processId} at position ${bestFit.start}`,
      start: bestFit.start,
      allocatedSize: size,
      fragmentation: this.calculateFragmentation()
    };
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
    let freeBlocks = [];
    let currentRun = 0;
    
    for (let i = 0; i <= this.memory.length; i++) {
      if (i < this.memory.length && this.memory[i] === null) {
        currentRun++;
      } else {
        if (currentRun > 0) {
          freeBlocks.push(currentRun);
          currentRun = 0;
        }
      }
    }
    
    const totalFree = freeBlocks.reduce((sum, block) => sum + block, 0);
    const largestFree = Math.max(...freeBlocks, 0);
    
    return {
      largestFreeBlock: largestFree,
      freeMemory: totalFree,
      fragmentationPercentage: ((totalFree - largestFree) / totalFree) * 100 || 0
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