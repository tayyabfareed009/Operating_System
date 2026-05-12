// Indexed File Allocation
export class IndexedAllocation {
  constructor(diskSize, maxFileSize) {
    this.diskSize = diskSize;
    this.maxFileSize = maxFileSize;
    this.disk = new Array(diskSize).fill(null);
    this.indexBlocks = new Map(); // fileName -> indexBlock
    this.files = new Map(); // fileName -> {indexBlock, blocks}
  }

  findFreeBlock() {
    for (let i = 0; i < this.disk.length; i++) {
      if (this.disk[i] === null) {
        return i;
      }
    }
    return -1;
  }

  allocateIndexBlock() {
    return this.findFreeBlock();
  }

  createFile(fileName, size) {
    if (this.files.has(fileName)) {
      return { success: false, message: "File already exists" };
    }
    
    if (size > this.maxFileSize) {
      return { success: false, message: `File size exceeds maximum (${this.maxFileSize})` };
    }

    // Allocate index block
    const indexBlock = this.allocateIndexBlock();
    if (indexBlock === -1) {
      return { success: false, message: "Not enough space for index block" };
    }

    // Allocate data blocks
    const dataBlocks = [];
    for (let i = 0; i < size; i++) {
      const block = this.findFreeBlock();
      if (block === -1) {
        // Rollback allocation
        this.disk[indexBlock] = null;
        for (const allocatedBlock of dataBlocks) {
          this.disk[allocatedBlock] = null;
        }
        return { success: false, message: "Not enough space for file data" };
      }
      dataBlocks.push(block);
      this.disk[block] = fileName;
    }

    // Store index block
    this.disk[indexBlock] = `${fileName}_INDEX`;
    this.indexBlocks.set(fileName, indexBlock);
    this.files.set(fileName, { indexBlock, blocks: dataBlocks, size });
    
    return { 
      success: true, 
      message: `File '${fileName}' created with index block ${indexBlock} and ${size} data blocks`,
      indexBlock,
      dataBlocks,
      size
    };
  }

  readFile(fileName) {
    if (!this.files.has(fileName)) {
      return { success: false, message: "File not found" };
    }
    
    const file = this.files.get(fileName);
    return {
      success: true,
      fileName,
      indexBlock: file.indexBlock,
      size: file.size,
      dataBlocks: file.blocks,
      content: `[File '${fileName}' - Index Block: ${file.indexBlock}, Data Blocks: ${file.blocks.join(', ')}]`
    };
  }

  deleteFile(fileName) {
    if (!this.files.has(fileName)) {
      return { success: false, message: "File not found" };
    }
    
    const file = this.files.get(fileName);
    
    // Free data blocks
    for (const block of file.blocks) {
      this.disk[block] = null;
    }
    
    // Free index block
    this.disk[file.indexBlock] = null;
    
    this.indexBlocks.delete(fileName);
    this.files.delete(fileName);
    
    return { 
      success: true, 
      message: `File '${fileName}' deleted successfully`,
      freedSpace: file.size + 1 // data blocks + index block
    };
  }

  getDiskMap() {
    const map = {
      indexBlocks: [],
      dataBlocks: []
    };
    
    for (let i = 0; i < this.disk.length; i++) {
      if (this.disk[i] !== null) {
        if (this.disk[i].endsWith('_INDEX')) {
          map.indexBlocks.push({
            block: i,
            fileName: this.disk[i].replace('_INDEX', '')
          });
        } else {
          map.dataBlocks.push({
            block: i,
            fileName: this.disk[i]
          });
        }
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
      allocationType: "Indexed Allocation",
      indexBlocksUsed: this.indexBlocks.size
    };
  }
}