import React, { useState } from 'react';
import { FirstFit } from '../algorithm/memory/FirstFit';
import { BestFit } from '../algorithm/memory/BestFit';
import { WorstFit } from '../algorithm/memory/WorstFit';
import { PageReplacement } from '../algorithm/memory/PageReplacement';

const MemorySimulator = () => {
  const [memorySize, setMemorySize] = useState(200);
  const [allocationStrategy, setAllocationStrategy] = useState('firstfit');
  const [replacementAlgorithm, setReplacementAlgorithm] = useState('all');
  const [processes, setProcesses] = useState([]);
  const [waitingQueue, setWaitingQueue] = useState([]);
  const [newProcess, setNewProcess] = useState({ id: '', size: 0, priority: 1 });
  const [memoryManager, setMemoryManager] = useState(null);
  const [memoryMap, setMemoryMap] = useState([]);
  const [pageRefString, setPageRefString] = useState('7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1');
  const [frameCount, setFrameCount] = useState(4);
  const [pageResults, setPageResults] = useState(null);
  const [selectedReplacement, setSelectedReplacement] = useState('all');
  const [pagingEnabled, setPagingEnabled] = useState(true);
  const [segmentationEnabled, setSegmentationEnabled] = useState(false);
  const [pageTable, setPageTable] = useState({});
  const [virtualMemory, setVirtualMemory] = useState([]);

  const strategies = {
    firstfit: FirstFit,
    bestfit: BestFit,
    worstfit: WorstFit
  };

  // Paging System
  const initializePaging = () => {
    const pageSize = 10;
    const numPages = Math.ceil(memorySize / pageSize);
    const newPageTable = {};
    for (let i = 0; i < numPages; i++) {
      newPageTable[i] = { frame: null, valid: false, dirty: false };
    }
    setPageTable(newPageTable);
    setVirtualMemory(new Array(numPages).fill(null));
  };

  // Segmentation System
  const [segments, setSegments] = useState([]);

  const initializeSegmentation = () => {
    setSegments([
      { id: 'Code', start: 0, size: 50, base: 0, limit: 50 },
      { id: 'Data', start: 50, size: 100, base: 50, limit: 100 },
      { id: 'Stack', start: 150, size: 50, base: 150, limit: 50 }
    ]);
  };

  const initializeMemory = () => {
    const Strategy = strategies[allocationStrategy];
    const manager = new Strategy(memorySize);
    setMemoryManager(manager);
    setMemoryMap(manager.getMemoryMap());
    if (pagingEnabled) initializePaging();
    if (segmentationEnabled) initializeSegmentation();
  };

  const allocateMemory = () => {
    if (!memoryManager) {
      initializeMemory();
    }
    
    if (newProcess.id && newProcess.size > 0) {
      const result = memoryManager.allocate(newProcess.id, newProcess.size);
      
      if (result.success) {
        setProcesses([...processes, { 
          id: newProcess.id, 
          size: newProcess.size,
          priority: newProcess.priority,
          status: 'Running'
        }]);
        
        // Check waiting queue
        if (waitingQueue.length > 0) {
          const waiting = [...waitingQueue];
          for (let i = 0; i < waiting.length; i++) {
            const waitingProcess = waiting[i];
            const retryResult = memoryManager.allocate(waitingProcess.id, waitingProcess.size);
            if (retryResult.success) {
              setProcesses(prev => [...prev, waitingProcess]);
              waiting.splice(i, 1);
              i--;
            }
          }
          setWaitingQueue(waiting);
        }
      } else {
        // Add to waiting queue
        alert(`${result.message}. Process ${newProcess.id} added to waiting queue.`);
        setWaitingQueue([...waitingQueue, { 
          id: newProcess.id, 
          size: newProcess.size,
          priority: newProcess.priority
        }]);
      }
      
      setMemoryMap(memoryManager.getMemoryMap());
      setNewProcess({ id: '', size: 0, priority: 1 });
    }
  };

  const deallocateMemory = (processId) => {
    if (memoryManager && window.confirm(`Deallocate memory for process ${processId}?`)) {
      const result = memoryManager.deallocate(processId);
      setProcesses(processes.filter(p => p.id !== processId));
      setMemoryMap(memoryManager.getMemoryMap());
      alert(result.message);
    }
  };

  const runPageReplacement = () => {
    const refString = pageRefString.split(',').map(s => parseInt(s.trim()));
    const results = {};
    
    if (selectedReplacement === 'all' || selectedReplacement === 'fifo') {
      results.fifo = PageReplacement.fifo(refString, frameCount);
    }
    if (selectedReplacement === 'all' || selectedReplacement === 'lru') {
      results.lru = PageReplacement.lru(refString, frameCount);
    }
    if (selectedReplacement === 'all' || selectedReplacement === 'optimal') {
      results.optimal = PageReplacement.optimal(refString, frameCount);
    }
    
    setPageResults(results);
  };

  const getFragmentationInfo = () => {
    if (!memoryManager) return null;
    const fragmentation = memoryManager.calculateFragmentation();
    return (
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-gray-500">Largest Free Block:</p>
          <p className="text-gray-800 font-semibold">{fragmentation.largestFreeBlock || 0} KB</p>
        </div>
        <div>
          <p className="text-gray-500">Fragmentation Rate:</p>
          <p className="text-gray-800 font-semibold">{fragmentation.fragmentationPercentage?.toFixed(1) || 0}%</p>
        </div>
        <div>
          <p className="text-gray-500">Free Blocks Count:</p>
          <p className="text-gray-800 font-semibold">{fragmentation.freeBlocks?.length || 0}</p>
        </div>
        <div>
          <p className="text-gray-500">Optimization Suggestion:</p>
          <p className="text-gray-800 font-semibold text-xs">
            {fragmentation.fragmentationPercentage > 30 ? 'Consider compaction' : 'Good state'}
          </p>
        </div>
      </div>
    );
  };

  // Page Table Visualization
  const PageTableView = () => {
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 px-3 py-2 text-xs">Virtual Page</th>
              <th className="border border-gray-300 px-3 py-2 text-xs">Physical Frame</th>
              <th className="border border-gray-300 px-3 py-2 text-xs">Valid Bit</th>
              <th className="border border-gray-300 px-3 py-2 text-xs">Dirty Bit</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(pageTable).slice(0, 10).map(([page, info]) => (
              <tr key={page}>
                <td className="border border-gray-300 px-3 py-1 text-center text-xs">{page}</td>
                <td className="border border-gray-300 px-3 py-1 text-center text-xs">{info.frame !== null ? info.frame : '—'}</td>
                <td className="border border-gray-300 px-3 py-1 text-center">
                  <span className={`inline-block w-2 h-2 rounded-full ${info.valid ? 'bg-green-500' : 'bg-red-500'}`}></span>
                </td>
                <td className="border border-gray-300 px-3 py-1 text-center">
                  <span className={`inline-block w-2 h-2 rounded-full ${info.dirty ? 'bg-yellow-500' : 'bg-gray-400'}`}></span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Segmentation Visualization
  const SegmentationView = () => {
    return (
      <div className="space-y-2">
        {segments.map((seg, idx) => (
          <div key={idx} className="flex items-center">
            <div className="w-16 text-sm font-semibold text-gray-700">{seg.id}</div>
            <div className="flex-1">
              <div className="relative h-8 bg-gray-100 rounded-lg overflow-hidden">
                <div 
                  className="absolute h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center text-white text-xs"
                  style={{ left: `${(seg.start / memorySize) * 100}%`, width: `${(seg.size / memorySize) * 100}%` }}
                >
                  {seg.size} KB
                </div>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Base: {seg.base}</span>
                <span>Limit: {seg.limit}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Memory Waiting Queue
  const WaitingQueueView = () => {
    if (waitingQueue.length === 0) return null;
    return (
      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center space-x-2 mb-2">
          <span className="text-yellow-600">⏳</span>
          <span className="text-sm font-semibold text-yellow-800">Waiting Queue ({waitingQueue.length})</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {waitingQueue.map((p, idx) => (
            <div key={idx} className="px-2 py-1 bg-yellow-100 rounded text-xs text-yellow-800">
              {p.id} (needs {p.size} KB)
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Memory Management Techniques Selection */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-4">
          <h2 className="text-lg font-semibold text-white">Memory Management Techniques</h2>
          <p className="text-white text-sm opacity-90">Paging, Segmentation & Virtual Memory</p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => {
                setPagingEnabled(true);
                setSegmentationEnabled(false);
                initializePaging();
              }}
              className={`p-4 rounded-xl border-2 transition-all ${pagingEnabled && !segmentationEnabled ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
            >
              <div className="text-2xl mb-2">📄</div>
              <div className="font-semibold">Paging</div>
              <div className="text-xs text-gray-500 mt-1">Fixed-size pages</div>
            </button>
            <button
              onClick={() => {
                setPagingEnabled(false);
                setSegmentationEnabled(true);
                initializeSegmentation();
              }}
              className={`p-4 rounded-xl border-2 transition-all ${segmentationEnabled && !pagingEnabled ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
            >
              <div className="text-2xl mb-2">📐</div>
              <div className="font-semibold">Segmentation</div>
              <div className="text-xs text-gray-500 mt-1">Variable-sized segments</div>
            </button>
            <button
              onClick={() => {
                setPagingEnabled(true);
                setSegmentationEnabled(true);
                initializePaging();
                initializeSegmentation();
              }}
              className={`p-4 rounded-xl border-2 transition-all ${pagingEnabled && segmentationEnabled ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
            >
              <div className="text-2xl mb-2">🎯</div>
              <div className="font-semibold">Combined</div>
              <div className="text-xs text-gray-500 mt-1">Paging + Segmentation</div>
            </button>
          </div>
        </div>
      </div>

      {/* Memory Allocation Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-4">
          <h2 className="text-lg font-semibold text-white">💾 Memory Allocation Strategies</h2>
          <p className="text-white text-sm opacity-90">First Fit, Best Fit & Worst Fit with Fragmentation Analysis</p>
        </div>
        
        <div className="p-6">
          {/* Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Memory Size (KB)</label>
              <input
                type="number"
                value={memorySize}
                onChange={(e) => setMemorySize(parseInt(e.target.value))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Allocation Algorithm</label>
              <select
                value={allocationStrategy}
                onChange={(e) => setAllocationStrategy(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              >
                <option value="firstfit">First Fit</option>
                <option value="bestfit">Best Fit (Minimizes Fragmentation)</option>
                <option value="worstfit">Worst Fit (Maximizes Fragmentation)</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={initializeMemory}
                className="w-full bg-blue-500 text-white rounded-xl px-4 py-2.5 font-medium hover:bg-blue-600 transition"
              >
                Initialize Memory
              </button>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => {
                  setProcesses([]);
                  setWaitingQueue([]);
                  initializeMemory();
                }}
                className="w-full bg-gray-500 text-white rounded-xl px-4 py-2.5 font-medium hover:bg-gray-600 transition"
              >
                Reset System
              </button>
            </div>
          </div>

          {/* Allocate New Process */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <h3 className="text-md font-semibold text-gray-700 mb-3">➕ Allocate New Process</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <input
                type="text"
                placeholder="Process ID"
                value={newProcess.id}
                onChange={(e) => setNewProcess({ ...newProcess, id: e.target.value })}
                className="border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              />
              <input
                type="number"
                placeholder="Memory Size (KB)"
                value={newProcess.size}
                onChange={(e) => setNewProcess({ ...newProcess, size: parseInt(e.target.value) })}
                className="border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              />
              <input
                type="number"
                placeholder="Priority"
                value={newProcess.priority}
                onChange={(e) => setNewProcess({ ...newProcess, priority: parseInt(e.target.value) })}
                className="border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              />
              <button
                onClick={allocateMemory}
                className="bg-green-500 text-white rounded-xl px-4 py-2.5 font-medium hover:bg-green-600 transition"
              >
                Allocate Memory
              </button>
            </div>
          </div>

          {/* Memory Visualization */}
          {memoryMap && memoryMap.length > 0 && (
            <div className="mt-6">
              <h3 className="text-md font-semibold text-gray-700 mb-3">Memory Map Visualization</h3>
              <div className="bg-gray-900 rounded-xl p-4">
                <div className="flex flex-wrap">
                  {memoryMap.map((block, idx) => (
                    <div
                      key={idx}
                      className={`${block.processId ? 'bg-gradient-to-br from-blue-500 to-purple-600' : 'bg-gray-600'} 
                        text-white p-2 m-0.5 rounded-lg text-center transition-all hover:scale-105 cursor-pointer
                        ${block.processId ? 'hover:shadow-lg' : 'hover:bg-gray-500'}`}
                      style={{ width: `${(block.size / memorySize) * 100}%`, minWidth: '60px' }}
                      onClick={() => block.processId && deallocateMemory(block.processId)}
                      title={block.processId ? `Click to deallocate ${block.processId}` : 'Free block'}
                    >
                      <div className="text-xs font-semibold">{block.processId || 'FREE'}</div>
                      <div className="text-xs">{block.size} KB</div>
                      <div className="text-xs text-gray-300 hidden sm:block">[{block.start}-{block.end}]</div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Memory Stats */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-600">📊 Memory Usage</p>
                  <div className="mt-2">
                    <div className="flex justify-between text-sm">
                      <span>Used: {memoryMap.filter(b => b.processId).reduce((sum, b) => sum + b.size, 0)} KB</span>
                      <span>Free: {memoryMap.filter(b => !b.processId).reduce((sum, b) => sum + b.size, 0)} KB</span>
                    </div>
                    <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${(memoryMap.filter(b => b.processId).reduce((sum, b) => sum + b.size, 0) / memorySize) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-600">🔧 Fragmentation Analysis</p>
                  {getFragmentationInfo()}
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-600">📋 Active Processes</p>
                  <div className="mt-2 space-y-1">
                    {processes.map(p => (
                      <div key={p.id} className="flex justify-between text-sm">
                        <span>{p.id}</span>
                        <span>{p.size} KB</span>
                        <span className="text-green-600">{p.status}</span>
                      </div>
                    ))}
                    {processes.length === 0 && <p className="text-gray-400 text-sm">No active processes</p>}
                  </div>
                </div>
              </div>
              
              {/* Waiting Queue */}
              <WaitingQueueView />
            </div>
          )}
        </div>
      </div>

      {/* Paging & Segmentation Visualization */}
      {(pagingEnabled || segmentationEnabled) && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-4">
            <h2 className="text-lg font-semibold text-white">
              {pagingEnabled && segmentationEnabled ? 'Combined Paging & Segmentation' : pagingEnabled ? 'Page Table' : 'Segmentation Table'}
            </h2>
          </div>
          <div className="p-6">
            {pagingEnabled && <PageTableView />}
            {segmentationEnabled && <SegmentationView />}
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                💡 <strong>Virtual Memory:</strong> {virtualMemory.length} virtual pages mapped to {frameCount} physical frames
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Page Replacement Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-orange-500 to-red-500 px-6 py-4">
          <h2 className="text-lg font-semibold text-white">📄 Page Replacement Algorithms</h2>
          <p className="text-white text-sm opacity-90">FIFO, LRU & Optimal (OPT) with Page Fault Simulation</p>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reference String</label>
              <input
                type="text"
                value={pageRefString}
                onChange={(e) => setPageRefString(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Frames</label>
              <input
                type="number"
                value={frameCount}
                onChange={(e) => setFrameCount(parseInt(e.target.value))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Algorithm</label>
              <select
                value={selectedReplacement}
                onChange={(e) => setSelectedReplacement(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-400"
              >
                <option value="all">All Algorithms (Compare)</option>
                <option value="fifo">FIFO (First In First Out)</option>
                <option value="lru">LRU (Least Recently Used)</option>
                <option value="optimal">OPTIMAL (Best Possible)</option>
              </select>
            </div>
          </div>
          
          <button
            onClick={runPageReplacement}
            className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl px-6 py-3 font-semibold hover:shadow-lg transition mb-6"
          >
            🚀 Run Page Replacement Simulation
          </button>

          {/* Page Replacement Results */}
          {pageResults && (
            <div className="space-y-4">
              {Object.entries(pageResults).map(([algo, result]) => (
                <div key={algo} className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold text-gray-800">
                        {result.algorithm} Algorithm
                      </h3>
                      <div className="flex space-x-3">
                        <div className="text-center">
                          <div className="text-red-600 text-xl font-bold">{result.totalFaults}</div>
                          <div className="text-xs text-gray-500">Page Faults</div>
                        </div>
                        <div className="text-center">
                          <div className="text-green-600 text-xl font-bold">{result.faultRate.toFixed(1)}%</div>
                          <div className="text-xs text-gray-500">Fault Rate</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 overflow-x-auto">
                    <div className="flex gap-1 min-w-max">
                      {result.pageFaults.map((fault, idx) => (
                        <div
                          key={idx}
                          className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold text-white text-sm transition-all ${
                            fault.type === 'MISS' ? 'bg-red-500' : 'bg-green-500'
                          }`}
                          title={`${fault.type} at step ${idx}`}
                        >
                          {fault.page}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Information Panel */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 border border-blue-100">
        <h3 className="text-md font-semibold text-gray-800 mb-3">📖 Memory Management Concepts</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-semibold text-blue-800">✅ Implemented Features:</p>
            <ul className="list-disc list-inside text-gray-700 mt-2 space-y-1">
              <li>First Fit, Best Fit, Worst Fit allocation</li>
              <li>Paging with page table visualization</li>
              <li>Segmentation with segment table</li>
              <li>Virtual memory with page replacement (FIFO, LRU, OPT)</li>
              <li>Dynamic memory allocation/deallocation</li>
              <li>Process waiting queue for memory</li>
              <li>Fragmentation analysis and optimization</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-green-800">🎯 Optimization Tips:</p>
            <ul className="list-disc list-inside text-gray-700 mt-2 space-y-1">
              <li>Best Fit minimizes internal fragmentation</li>
              <li>LRU gives better page fault performance</li>
              <li>Optimal algorithm shows best theoretical results</li>
              <li>Larger frame count reduces page faults</li>
              <li>Memory compaction reduces external fragmentation</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MemorySimulator;