// Linked File Allocation
export class LinkedAllocation {
  constructor(diskSize) {
    this.diskSize = diskSize;
    this.disk = new Array(diskSize).fill(null);
    this.nextPointer = new Array(diskSize).fill(-1);
    this.files = new Map(); // fileName -> {startBlock, size}
  }

  findFreeBlock() {
    for (let i = 0; i < this.disk.length; i++) {
      if (this.disk[i] === null) {
        return i;
      }
    }
    return -1;
  }

  createFile(fileName, size) {
    if (this.files.has(fileName)) {
      return { success: false, message: "File already exists" };
    }

    const blocks = [];
    let startBlock = -1;
    
    for (let i = 0; i < size; i++) {
      const freeBlock = this.findFreeBlock();
      if (freeBlock === -1) {
        // Rollback allocation
        for (const block of blocks) {
          this.disk[block] = null;
          this.nextPointer[block] = -1;
        }
        return { success: false, message: "Not enough disk space" };
      }
      
      blocks.push(freeBlock);
      this.disk[freeBlock] = fileName;
      
      if (i === 0) {
        startBlock = freeBlock;
      } else {
        this.nextPointer[blocks[i - 1]] = freeBlock;
      }
    }
    
    this.nextPointer[blocks[blocks.length - 1]] = -1; // End of file
    this.files.set(fileName, { startBlock, size });
    
    return { 
      success: true, 
      message: `File '${fileName}' created with ${size} blocks starting at block ${startBlock}`,
      startBlock,
      size
    };
  }

  readFile(fileName) {
    if (!this.files.has(fileName)) {
      return { success: false, message: "File not found" };
    }
    
    const file = this.files.get(fileName);
    const blocks = [];
    let currentBlock = file.startBlock;
    
    while (currentBlock !== -1) {
      blocks.push(currentBlock);
      currentBlock = this.nextPointer[currentBlock];
    }
    
    return {
      success: true,
      fileName,
      startBlock: file.startBlock,
      size: file.size,
      blocks,
      content: `[File '${fileName}' stored in blocks: ${blocks.join(' -> ')}]`
    };
  }

  deleteFile(fileName) {
    if (!this.files.has(fileName)) {
      return { success: false, message: "File not found" };
    }
    
    const file = this.files.get(fileName);
    let currentBlock = file.startBlock;
    let freedSpace = 0;
    
    while (currentBlock !== -1) {
      const nextBlock = this.nextPointer[currentBlock];
      this.disk[currentBlock] = null;
      this.nextPointer[currentBlock] = -1;
      freedSpace++;
      currentBlock = nextBlock;
    }
    
    this.files.delete(fileName);
    
    return { 
      success: true, 
      message: `File '${fileName}' deleted successfully`,
      freedSpace
    };
  }

  getDiskMap() {
    const map = [];
    for (let i = 0; i < this.disk.length; i++) {
      if (this.disk[i] !== null) {
        map.push({
          block: i,
          fileName: this.disk[i],
          nextBlock: this.nextPointer[i]
        });
      }
    }
    return map;
  }

  getStats() {
    const usedSpace = this.disk.filter(block => block !== null).length;
    return {
      totalSpace: this.diskSize,
      usedSpace,
      freeSpace: this.diskSize - usedSpace,
      filesCount: this.files.size,
      allocationType: "Linked Allocation"
    };
  }
}