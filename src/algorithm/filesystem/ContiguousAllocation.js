// Contiguous File Allocation
export class ContiguousAllocation {
  constructor(diskSize) {
    this.diskSize = diskSize;
    this.disk = new Array(diskSize).fill(null);
    this.files = new Map(); // fileName -> {start, size}
  }

  createFile(fileName, size) {
    if (this.files.has(fileName)) {
      return { success: false, message: "File already exists" };
    }

    // Find contiguous free space
    let start = -1;
    let currentRun = 0;
    
    for (let i = 0; i < this.disk.length; i++) {
      if (this.disk[i] === null) {
        if (currentRun === 0) start = i;
        currentRun++;
        
        if (currentRun === size) {
          // Found space
          for (let j = start; j < start + size; j++) {
            this.disk[j] = fileName;
          }
          this.files.set(fileName, { start, size });
          return { 
            success: true, 
            message: `File '${fileName}' created with size ${size} at position ${start}`,
            start,
            size
          };
        }
      } else {
        currentRun = 0;
        start = -1;
      }
    }
    
    return { success: false, message: "Not enough contiguous space for file" };
  }

  readFile(fileName) {
    if (!this.files.has(fileName)) {
      return { success: false, message: "File not found" };
    }
    
    const file = this.files.get(fileName);
    return {
      success: true,
      fileName,
      start: file.start,
      size: file.size,
      content: `[Data from ${fileName} at blocks ${file.start}-${file.start + file.size - 1}]`
    };
  }

  deleteFile(fileName) {
    if (!this.files.has(fileName)) {
      return { success: false, message: "File not found" };
    }
    
    const file = this.files.get(fileName);
    for (let i = file.start; i < file.start + file.size; i++) {
      this.disk[i] = null;
    }
    this.files.delete(fileName);
    
    return { 
      success: true, 
      message: `File '${fileName}' deleted successfully`,
      freedSpace: file.size
    };
  }

  getDiskMap() {
    const map = [];
    let currentFile = null;
    let currentStart = 0;
    
    for (let i = 0; i <= this.disk.length; i++) {
      if (i === this.disk.length || this.disk[i] !== currentFile) {
        if (currentFile !== null) {
          map.push({
            fileName: currentFile,
            start: currentStart,
            end: i - 1,
            size: i - currentStart
          });
        } else if (currentStart < i) {
          map.push({
            fileName: null,
            start: currentStart,
            end: i - 1,
            size: i - currentStart
          });
        }
        if (i < this.disk.length) {
          currentFile = this.disk[i];
          currentStart = i;
        }
      }
    }
    
    return map;
  }

  getFragmentation() {
    const freeBlocks = [];
    let currentRun = 0;
    
    for (let i = 0; i <= this.disk.length; i++) {
      if (i < this.disk.length && this.disk[i] === null) {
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
      totalFreeSpace: totalFree,
      largestFreeBlock: largestFree,
      freeBlocksCount: freeBlocks.length,
      fragmentationPercentage: totalFree > 0 ? ((totalFree - largestFree) / totalFree) * 100 : 0,
      freeBlocks
    };
  }

  getStats() {
    const usedSpace = this.disk.filter(block => block !== null).length;
    return {
      totalSpace: this.diskSize,
      usedSpace,
      freeSpace: this.diskSize - usedSpace,
      filesCount: this.files.size,
      fragmentation: this.getFragmentation()
    };
  }
}