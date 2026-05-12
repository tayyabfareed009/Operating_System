// Page Replacement Algorithms
export class PageReplacement {
  
  // FIFO Page Replacement
  static fifo(referenceString, frameCount) {
    const frames = [];
    const pageFaults = [];
    let faultCount = 0;
    
    for (let i = 0; i < referenceString.length; i++) {
      const page = referenceString[i];
      
      if (!frames.includes(page)) {
        faultCount++;
        pageFaults.push({ index: i, page, type: "MISS" });
        
        if (frames.length >= frameCount) {
          frames.shift(); // Remove oldest page
        }
        frames.push(page);
      } else {
        pageFaults.push({ index: i, page, type: "HIT" });
      }
    }
    
    return {
      algorithm: "FIFO",
      totalFaults: faultCount,
      faultRate: (faultCount / referenceString.length) * 100,
      pageFaults,
      frames
    };
  }
  
  // LRU Page Replacement
  static lru(referenceString, frameCount) {
    const frames = [];
    const lastUsed = new Map();
    const pageFaults = [];
    let faultCount = 0;
    
    for (let i = 0; i < referenceString.length; i++) {
      const page = referenceString[i];
      
      if (!frames.includes(page)) {
        faultCount++;
        pageFaults.push({ index: i, page, type: "MISS" });
        
        if (frames.length >= frameCount) {
          // Find least recently used page
          let lruPage = frames[0];
          let lruTime = lastUsed.get(lruPage) || 0;
          
          for (const frame of frames) {
            const time = lastUsed.get(frame) || 0;
            if (time < lruTime) {
              lruTime = time;
              lruPage = frame;
            }
          }
          
          const index = frames.indexOf(lruPage);
          if (index !== -1) {
            frames[index] = page;
          }
        } else {
          frames.push(page);
        }
      } else {
        pageFaults.push({ index: i, page, type: "HIT" });
      }
      
      lastUsed.set(page, i);
    }
    
    return {
      algorithm: "LRU",
      totalFaults: faultCount,
      faultRate: (faultCount / referenceString.length) * 100,
      pageFaults,
      frames
    };
  }
  
  // Optimal Page Replacement
  static optimal(referenceString, frameCount) {
    const frames = [];
    const pageFaults = [];
    let faultCount = 0;
    
    for (let i = 0; i < referenceString.length; i++) {
      const page = referenceString[i];
      
      if (!frames.includes(page)) {
        faultCount++;
        pageFaults.push({ index: i, page, type: "MISS" });
        
        if (frames.length >= frameCount) {
          // Find page that will not be used for the longest time
          let farthestIndex = -1;
          let pageToReplace = frames[0];
          
          for (const frame of frames) {
            let nextUse = referenceString.slice(i + 1).indexOf(frame);
            if (nextUse === -1) {
              pageToReplace = frame;
              break;
            }
            if (nextUse > farthestIndex) {
              farthestIndex = nextUse;
              pageToReplace = frame;
            }
          }
          
          const index = frames.indexOf(pageToReplace);
          if (index !== -1) {
            frames[index] = page;
          }
        } else {
          frames.push(page);
        }
      } else {
        pageFaults.push({ index: i, page, type: "HIT" });
      }
    }
    
    return {
      algorithm: "OPTIMAL",
      totalFaults: faultCount,
      faultRate: (faultCount / referenceString.length) * 100,
      pageFaults,
      frames
    };
  }
}