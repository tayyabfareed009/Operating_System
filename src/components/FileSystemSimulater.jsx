import React, { useState } from 'react';
import { ContiguousAllocation } from '../algorithm/filesystem/ContiguousAllocation';
import { LinkedAllocation } from '../algorithm/filesystem/LinkedAllocation';
import { IndexedAllocation } from '../algorithm/filesystem/IndexedAllocation';

const FileSystemSimulator = () => {
  const [diskSize, setDiskSize] = useState(200);
  const [allocationType, setAllocationType] = useState('contiguous');
  const [fileSystem, setFileSystem] = useState(null);
  const [newFile, setNewFile] = useState({ name: '', size: 0, content: '' });
  const [currentFile, setCurrentFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [writeContent, setWriteContent] = useState('');
  const [stats, setStats] = useState(null);
  const [accessLogs, setAccessLogs] = useState([]);
  const [deadlockDetected, setDeadlockDetected] = useState(false);
  const [deadlockedProcesses, setDeadlockedProcesses] = useState([]);
  const [activeProcesses, setActiveProcesses] = useState([
    { id: 'P1', files: [] },
    { id: 'P2', files: [] },
    { id: 'P3', files: [] }
  ]);
  const [selectedProcess, setSelectedProcess] = useState('P1');
  const [fileLocks, setFileLocks] = useState(new Map());
  const [fileData, setFileData] = useState(new Map()); // Store actual file content

  const allocationSystems = {
    contiguous: ContiguousAllocation,
    linked: LinkedAllocation,
    indexed: IndexedAllocation
  };

  const initializeFileSystem = () => {
    let fs;
    if (allocationType === 'indexed') {
      fs = new IndexedAllocation(diskSize, 30);
    } else {
      fs = new allocationSystems[allocationType](diskSize);
    }
    setFileSystem(fs);
    setStats(fs.getStats());
    setCurrentFile(null);
    setAccessLogs([]);
    setDeadlockDetected(false);
    setFileLocks(new Map());
    setFileData(new Map());
    setFileContent('');
    setWriteContent('');
  };

  // Create file with initial content
  const createFile = () => {
    if (fileSystem && newFile.name && newFile.size > 0) {
      if (fileSystem.files && fileSystem.files.has(newFile.name)) {
        alert(`File '${newFile.name}' already exists!`);
        return;
      }
      
      const result = fileSystem.createFile(newFile.name, newFile.size);
      
      if (result.success) {
        // Store initial file content
        const initialContent = newFile.content || `# File: ${newFile.name}\nCreated: ${new Date().toLocaleString()}\nSize: ${newFile.size} blocks\nContent:\n`;
        fileData.set(newFile.name, initialContent);
        
        alert(`✅ File '${newFile.name}' created successfully!`);
        
        setActiveProcesses(prev => prev.map(p => 
          p.id === selectedProcess 
            ? { ...p, files: [...p.files, { name: newFile.name, access: 'read-write', locked: false }] }
            : p
        ));
        
        setStats(fileSystem.getStats());
        logAccess('CREATE', newFile.name, selectedProcess, true);
        setNewFile({ name: '', size: 0, content: '' });
      } else {
        alert(result.message);
      }
    }
  };

  // Read file content
  const readFile = (fileName, processId) => {
    if (fileSystem) {
      const lock = fileLocks.get(fileName);
      if (lock && lock.processId !== processId && lock.mode === 'write') {
        checkDeadlock(fileName, processId, 'read');
        return;
      }
      
      const fileContent_data = fileData.get(fileName);
      if (fileContent_data) {
        setCurrentFile({ fileName, content: fileContent_data });
        setFileContent(fileContent_data);
        logAccess('READ', fileName, processId, true);
        
        const accessTime = Date.now();
        setAccessLogs(prev => [...prev, {
          file: fileName,
          process: processId,
          operation: 'READ',
          time: accessTime,
          duration: Math.floor(Math.random() * 30) + 10,
          contentLength: fileContent_data.length
        }]);
        
        alert(`📖 Reading file '${fileName}'\nContent length: ${fileContent_data.length} characters`);
      } else {
        logAccess('READ', fileName, processId, false, 'File content not found');
        alert(`File '${fileName}' has no content`);
      }
    }
  };

  // Write/Modify file content
  const writeFile = (fileName, processId, content) => {
    if (fileSystem) {
      const lock = fileLocks.get(fileName);
      if (lock && lock.processId !== processId) {
        checkDeadlock(fileName, processId, 'write');
        return;
      }
      
      // Acquire write lock
      fileLocks.set(fileName, { processId, mode: 'write', timestamp: Date.now() });
      
      // Update file content
      const existingContent = fileData.get(fileName) || '';
      const newContent = existingContent + content;
      fileData.set(fileName, newContent);
      
      logAccess('WRITE', fileName, processId, true);
      alert(`✍️ Process ${processId} wrote to ${fileName}\nAdded: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}"`);
      
      const accessTime = Date.now();
      setAccessLogs(prev => [...prev, {
        file: fileName,
        process: processId,
        operation: 'WRITE',
        time: accessTime,
        duration: Math.floor(Math.random() * 50) + 20,
        contentWritten: content.length
      }]);
      
      // Update current file view if it's the same file
      if (currentFile && currentFile.fileName === fileName) {
        setCurrentFile({ fileName, content: newContent });
        setFileContent(newContent);
      }
      
      // Release lock after operation
      setTimeout(() => {
        fileLocks.delete(fileName);
      }, 500);
    }
  };

  // Overwrite entire file content
  const overwriteFile = (fileName, processId, content) => {
    if (fileSystem) {
      const lock = fileLocks.get(fileName);
      if (lock && lock.processId !== processId) {
        checkDeadlock(fileName, processId, 'write');
        return;
      }
      
      fileLocks.set(fileName, { processId, mode: 'write', timestamp: Date.now() });
      fileData.set(fileName, content);
      
      logAccess('OVERWRITE', fileName, processId, true);
      alert(`📝 Process ${processId} overwrote ${fileName}`);
      
      const accessTime = Date.now();
      setAccessLogs(prev => [...prev, {
        file: fileName,
        process: processId,
        operation: 'OVERWRITE',
        time: accessTime,
        duration: Math.floor(Math.random() * 40) + 15,
        contentWritten: content.length
      }]);
      
      if (currentFile && currentFile.fileName === fileName) {
        setCurrentFile({ fileName, content });
        setFileContent(content);
      }
      
      setTimeout(() => {
        fileLocks.delete(fileName);
      }, 500);
    }
  };

  // Append to file
  const appendToFile = (fileName, processId, content) => {
    if (fileSystem) {
      const lock = fileLocks.get(fileName);
      if (lock && lock.processId !== processId) {
        checkDeadlock(fileName, processId, 'write');
        return;
      }
      
      fileLocks.set(fileName, { processId, mode: 'write', timestamp: Date.now() });
      const existingContent = fileData.get(fileName) || '';
      const newContent = existingContent + '\n' + content;
      fileData.set(fileName, newContent);
      
      logAccess('APPEND', fileName, processId, true);
      alert(`➕ Process ${processId} appended to ${fileName}`);
      
      setAccessLogs(prev => [...prev, {
        file: fileName,
        process: processId,
        operation: 'APPEND',
        time: Date.now(),
        duration: Math.floor(Math.random() * 25) + 10
      }]);
      
      if (currentFile && currentFile.fileName === fileName) {
        setCurrentFile({ fileName, content: newContent });
        setFileContent(newContent);
      }
      
      setTimeout(() => {
        fileLocks.delete(fileName);
      }, 500);
    }
  };

  const deleteFile = (fileName, processId) => {
    if (fileSystem && window.confirm(`Delete file '${fileName}'? This will also delete all content.`)) {
      const result = fileSystem.deleteFile(fileName);
      alert(result.message);
      fileData.delete(fileName);
      setStats(fileSystem.getStats());
      logAccess('DELETE', fileName, processId, result.success);
      setCurrentFile(null);
      setFileContent('');
      
      setActiveProcesses(prev => prev.map(p => 
        p.id === processId 
          ? { ...p, files: p.files.filter(f => f.name !== fileName) }
          : p
      ));
      
      fileLocks.delete(fileName);
    }
  };

  // Deadlock Detection and Resolution
  const checkDeadlock = (fileName, processId, operation) => {
    const lock = fileLocks.get(fileName);
    if (lock) {
      const deadlock = detectDeadlock();
      if (deadlock) {
        setDeadlockDetected(true);
        setDeadlockedProcesses(deadlock);
        alert(`⚠️ DEADLOCK DETECTED! Processes ${deadlock.join(', ')} are waiting for files held by each other.`);
      } else {
        alert(`⏳ Process ${processId} waiting for file '${fileName}' (locked by ${lock.processId} for ${lock.mode})`);
        logAccess(operation, fileName, processId, false, `Waiting for lock held by ${lock.processId}`);
      }
    }
  };

  const detectDeadlock = () => {
    const waitGraph = new Map();
    
    for (const [file, lock] of fileLocks.entries()) {
      for (const process of activeProcesses) {
        const waitingFor = process.files.find(f => f.name === file && !f.locked);
        if (waitingFor && lock.processId !== process.id) {
          if (!waitGraph.has(process.id)) waitGraph.set(process.id, []);
          waitGraph.get(process.id).push(lock.processId);
        }
      }
    }
    
    const visited = new Set();
    const recursionStack = new Set();
    
    const hasCycle = (node) => {
      if (!waitGraph.has(node)) return false;
      if (recursionStack.has(node)) return true;
      if (visited.has(node)) return false;
      
      visited.add(node);
      recursionStack.add(node);
      
      const neighbors = waitGraph.get(node) || [];
      for (const neighbor of neighbors) {
        if (hasCycle(neighbor)) return true;
      }
      
      recursionStack.delete(node);
      return false;
    };
    
    for (const node of waitGraph.keys()) {
      if (hasCycle(node)) {
        return Array.from(recursionStack);
      }
    }
    return null;
  };

  const resolveDeadlock = () => {
    if (deadlockedProcesses.length > 0) {
      const terminated = deadlockedProcesses[deadlockedProcesses.length - 1];
      alert(`🔧 Resolving deadlock: Terminating process ${terminated} and releasing resources`);
      
      for (const [file, lock] of fileLocks.entries()) {
        if (lock.processId === terminated) {
          fileLocks.delete(file);
        }
      }
      
      setActiveProcesses(prev => prev.filter(p => p.id !== terminated));
      setDeadlockDetected(false);
      setDeadlockedProcesses([]);
      
      logAccess('DEADLOCK_RESOLVE', 'system', terminated, true, `Process terminated`);
    }
  };

  const logAccess = (operation, fileName, processId, success, message = '') => {
    const log = {
      timestamp: new Date().toLocaleTimeString(),
      operation,
      file: fileName,
      process: processId,
      success,
      message: message || (success ? 'Completed' : 'Failed')
    };
    setAccessLogs(prev => [log, ...prev].slice(0, 20));
  };

  const calculateFragmentationRate = () => {
    if (!stats) return 0;
    const freeSpace = stats.freeSpace;
    let largestFreeBlock = 0;
    if (fileSystem && fileSystem.getDiskMap) {
      const diskMap = fileSystem.getDiskMap();
      if (Array.isArray(diskMap)) {
        largestFreeBlock = Math.max(...diskMap.filter(b => !b.fileName).map(b => b.size), 0);
      }
    }
    return freeSpace > 0 ? ((freeSpace - largestFreeBlock) / freeSpace) * 100 : 0;
  };

  // File Content Viewer with Edit Capability
  const FileContentViewer = () => {
    if (!currentFile) return null;
    
    return (
      <div className="mt-6 bg-gradient-to-br from-gray-50 to-white rounded-xl p-5 border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">📄</span>
            <h3 className="text-lg font-semibold text-gray-800">{currentFile.fileName}</h3>
            <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">Loaded</span>
          </div>
          <button
            onClick={() => {
              setCurrentFile(null);
              setFileContent('');
              setWriteContent('');
            }}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>
        
        {/* File Content Display */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">File Content:</label>
          <textarea
            value={fileContent}
            onChange={(e) => setFileContent(e.target.value)}
            rows="8"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 font-mono text-sm focus:outline-none focus:border-blue-400"
            placeholder="File content will appear here..."
          />
        </div>
        
        {/* Write/Modify Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Append/Add Content:</label>
            <textarea
              value={writeContent}
              onChange={(e) => setWriteContent(e.target.value)}
              rows="3"
              className="w-full border border-gray-300 rounded-xl px-4 py-2 font-mono text-sm focus:outline-none focus:border-blue-400"
              placeholder="Enter text to append to file..."
            />
            <div className="flex space-x-2 mt-2">
              <button
                onClick={() => {
                  if (writeContent) {
                    appendToFile(currentFile.fileName, selectedProcess, writeContent);
                    setWriteContent('');
                  } else {
                    alert('Please enter content to append');
                  }
                }}
                className="flex-1 bg-blue-500 text-white rounded-lg px-3 py-2 text-sm hover:bg-blue-600 transition"
              >
                ➕ Append
              </button>
              <button
                onClick={() => {
                  if (fileContent) {
                    overwriteFile(currentFile.fileName, selectedProcess, fileContent);
                  } else {
                    alert('No content to save');
                  }
                }}
                className="flex-1 bg-green-500 text-white rounded-lg px-3 py-2 text-sm hover:bg-green-600 transition"
              >
                💾 Save Changes
              </button>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Quick Actions:</label>
            <div className="space-y-2">
              <button
                onClick={() => {
                  const timestamp = `\n[${new Date().toLocaleString()}] ${selectedProcess}: `;
                  appendToFile(currentFile.fileName, selectedProcess, timestamp);
                }}
                className="w-full bg-purple-100 text-purple-700 rounded-lg px-3 py-2 text-sm hover:bg-purple-200 transition"
              >
                ⏰ Add Timestamp
              </button>
              <button
                onClick={() => {
                  const separator = '\n' + '='.repeat(50) + '\n';
                  appendToFile(currentFile.fileName, selectedProcess, separator);
                }}
                className="w-full bg-gray-100 text-gray-700 rounded-lg px-3 py-2 text-sm hover:bg-gray-200 transition"
              >
                📏 Add Separator
              </button>
              <button
                onClick={() => {
                  const newContent = prompt('Enter new content for the entire file:', fileContent);
                  if (newContent !== null) {
                    setFileContent(newContent);
                    overwriteFile(currentFile.fileName, selectedProcess, newContent);
                  }
                }}
                className="w-full bg-orange-100 text-orange-700 rounded-lg px-3 py-2 text-sm hover:bg-orange-200 transition"
              >
                ✏️ Edit Full Content
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // File List with Content Preview
  const FileListWithPreview = () => {
    if (!fileSystem || !fileSystem.files) return null;
    
    const files = Array.from(fileSystem.files.keys());
    if (files.length === 0) {
      return <div className="text-center py-8 text-gray-400">No files created yet</div>;
    }
    
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {files.map(fileName => {
          const file = fileSystem.files.get(fileName);
          const content = fileData.get(fileName) || '';
          const preview = content.substring(0, 60);
          const lock = fileLocks.get(fileName);
          
          return (
            <div key={fileName} className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:shadow-md transition">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">📄</span>
                    <span className="font-semibold text-gray-800">{fileName}</span>
                    {lock && (
                      <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-xs rounded">
                        🔒 Locked by {lock.processId}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Size: {file?.size || 0} blocks</div>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => readFile(fileName, selectedProcess)}
                    className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200"
                  >
                    Read
                  </button>
                  <button
                    onClick={() => {
                      const newContent = prompt(`Enter content to append to ${fileName}:`);
                      if (newContent) {
                        appendToFile(fileName, selectedProcess, newContent);
                      }
                    }}
                    className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs hover:bg-green-200"
                  >
                    Write
                  </button>
                  <button
                    onClick={() => deleteFile(fileName, selectedProcess)}
                    className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {preview && (
                <div className="mt-2 p-2 bg-white rounded border border-gray-200">
                  <p className="text-xs text-gray-600 font-mono truncate">
                    {preview}{content.length > 60 ? '...' : ''}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Access Time Gantt Chart
  const AccessTimeGantt = () => {
    const maxDuration = Math.max(...accessLogs.map(log => log.duration || 0), 1);
    
    return (
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {accessLogs.map((log, idx) => (
          <div key={idx} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded">
            <div className="w-20 text-xs text-gray-500">{log.timestamp}</div>
            <div className="w-16 text-xs font-semibold" style={{
              color: log.operation === 'READ' ? '#3B82F6' : 
                     log.operation === 'WRITE' ? '#F59E0B' : 
                     log.operation === 'CREATE' ? '#10B981' : 
                     log.operation === 'APPEND' ? '#8B5CF6' : '#EF4444'
            }}>
              {log.operation}
            </div>
            <div className="w-16 text-xs truncate">{log.file}</div>
            <div className="flex-1">
              <div className="relative h-6 bg-gray-100 rounded-lg overflow-hidden">
                <div 
                  className="absolute h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center px-2 text-white text-xs"
                  style={{ width: `${(log.duration / maxDuration) * 100}%` }}
                >
                  {log.duration}ms
                </div>
              </div>
            </div>
            <div className="w-12 text-xs text-gray-500">{log.process}</div>
            {log.contentWritten && (
              <div className="w-16 text-xs text-gray-400">{log.contentWritten} chars</div>
            )}
          </div>
        ))}
        {accessLogs.length === 0 && (
          <div className="text-center py-8 text-gray-400">No file access yet. Create and modify files!</div>
        )}
      </div>
    );
  };

  // Disk Usage Gantt
  const DiskUsageGantt = () => {
    if (!stats) return null;
    
    const usedPercent = (stats.usedSpace / stats.totalSpace) * 100;
    const freePercent = (stats.freeSpace / stats.totalSpace) * 100;
    
    return (
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>💿 Disk Usage</span>
            <span>{stats.usedSpace} / {stats.totalSpace} blocks ({usedPercent.toFixed(1)}%)</span>
          </div>
          <div className="h-10 bg-gray-200 rounded-lg overflow-hidden flex">
            <div 
              className="bg-gradient-to-r from-blue-500 to-green-500 h-full flex items-center justify-center text-white text-xs font-semibold"
              style={{ width: `${usedPercent}%` }}
            >
              Used ({stats.usedSpace})
            </div>
            <div 
              className="bg-gray-300 h-full flex items-center justify-center text-gray-600 text-xs"
              style={{ width: `${freePercent}%` }}
            >
              Free ({stats.freeSpace})
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div className="bg-gray-50 rounded-lg p-2 text-center">
            <p className="text-gray-500 text-xs">Total Space</p>
            <p className="font-semibold text-sm">{stats.totalSpace} blocks</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-2 text-center">
            <p className="text-gray-500 text-xs">Files</p>
            <p className="font-semibold text-sm">{stats.filesCount}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-2 text-center">
            <p className="text-gray-500 text-xs">Fragmentation</p>
            <p className="font-semibold text-sm text-orange-600">{calculateFragmentationRate().toFixed(1)}%</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-2 text-center">
            <p className="text-gray-500 text-xs">Total Content</p>
            <p className="font-semibold text-sm">
              {Array.from(fileData.values()).reduce((sum, content) => sum + content.length, 0)} chars
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* File System Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">📁 File System Simulation</h2>
              <p className="text-white text-sm opacity-90">Real file content creation, reading, writing, and modification</p>
            </div>
            <div className="flex space-x-2">
              <span className="px-2 py-1 bg-white/20 rounded-lg text-white text-xs">
                {allocationType.toUpperCase()} Allocation
              </span>
            </div>
          </div>
        </div>
        
        <div className="p-6">
          {/* Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Disk Size (blocks)</label>
              <input
                type="number"
                value={diskSize}
                onChange={(e) => setDiskSize(parseInt(e.target.value))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-green-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Allocation Type</label>
              <select
                value={allocationType}
                onChange={(e) => setAllocationType(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-green-400"
              >
                <option value="contiguous">Contiguous Allocation</option>
                <option value="linked">Linked Allocation</option>
                <option value="indexed">Indexed Allocation</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Active Process</label>
              <select
                value={selectedProcess}
                onChange={(e) => setSelectedProcess(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-green-400"
              >
                {activeProcesses.map(p => (
                  <option key={p.id} value={p.id}>{p.id}</option>
                ))}
              </select>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={initializeFileSystem}
                className="flex-1 bg-blue-500 text-white rounded-xl px-4 py-2.5 font-medium hover:bg-blue-600 transition"
              >
                Initialize FS
              </button>
              <button
                onClick={() => {
                  initializeFileSystem();
                  setActiveProcesses([
                    { id: 'P1', files: [] },
                    { id: 'P2', files: [] },
                    { id: 'P3', files: [] }
                  ]);
                  setAccessLogs([]);
                }}
                className="flex-1 bg-gray-500 text-white rounded-xl px-4 py-2.5 font-medium hover:bg-gray-600 transition"
              >
                Reset
              </button>
            </div>
          </div>

          {/* File Creation */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <h3 className="text-md font-semibold text-gray-700 mb-3">➕ Create New File with Initial Content</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
              <input
                type="text"
                placeholder="File Name"
                value={newFile.name}
                onChange={(e) => setNewFile({ ...newFile, name: e.target.value })}
                className="border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-green-400"
              />
              <input
                type="number"
                placeholder="File Size (blocks)"
                value={newFile.size}
                onChange={(e) => setNewFile({ ...newFile, size: parseInt(e.target.value) })}
                className="border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-green-400"
              />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium text-gray-700 mb-2">Initial Content (Optional):</label>
              <textarea
                placeholder="Enter initial file content..."
                value={newFile.content}
                onChange={(e) => setNewFile({ ...newFile, content: e.target.value })}
                rows="3"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-green-400 font-mono text-sm"
              />
            </div>
            <button
              onClick={createFile}
              className="w-full bg-green-500 text-white rounded-xl px-4 py-2.5 font-medium hover:bg-green-600 transition"
            >
              Create File
            </button>
          </div>

          {/* Disk Usage Gantt */}
          {stats && <DiskUsageGantt />}
        </div>
      </div>

      {/* File List with Content */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-4">
          <h2 className="text-lg font-semibold text-white">📋 File System Contents</h2>
          <p className="text-white text-sm opacity-90">Click Read to view and modify file content</p>
        </div>
        <div className="p-6">
          <FileListWithPreview />
        </div>
      </div>

      {/* File Content Editor */}
      <FileContentViewer />

      {/* Process File Access */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-orange-500 to-red-500 px-6 py-4">
          <h2 className="text-lg font-semibold text-white">🔄 Concurrent File Access Simulation</h2>
          <p className="text-white text-sm opacity-90">Multiple processes accessing same files - Deadlock simulation</p>
        </div>
        <div className="p-6">
          {/* Deadlock Alert */}
          {deadlockDetected && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-red-600 text-xl">⚠️</span>
                    <span className="font-semibold text-red-800">Deadlock Detected!</span>
                  </div>
                  <p className="text-sm text-red-700 mt-1">
                    Processes {deadlockedProcesses.join(', ')} are deadlocked waiting for files
                  </p>
                </div>
                <button
                  onClick={resolveDeadlock}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
                >
                  Resolve Deadlock
                </button>
              </div>
              <div className="mt-3 flex items-center justify-center space-x-4">
                {deadlockedProcesses.map((p, idx) => (
                  <React.Fragment key={p}>
                    <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center text-white font-bold">
                      {p}
                    </div>
                    {idx < deadlockedProcesses.length - 1 && (
                      <div className="text-red-500 text-2xl">→</div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
          
          <p className="text-sm text-gray-600 mb-3">
            💡 <strong>File Locking:</strong> When a process writes to a file, it acquires a write lock. 
            Other processes trying to access the same file will wait, potentially causing deadlock.
          </p>
        </div>
      </div>

      {/* Access Performance Gantt */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-4">
          <h2 className="text-lg font-semibold text-white">⏱️ File Access Performance</h2>
          <p className="text-white text-sm opacity-90">Access times and operation tracking</p>
        </div>
        <div className="p-6">
          <AccessTimeGantt />
        </div>
      </div>

      {/* Info Panel */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200">
        <h3 className="text-md font-semibold text-blue-800 mb-3">✍️ File Operations Guide</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-semibold">📝 Write Operations:</p>
            <ul className="list-disc list-inside text-gray-700 mt-1 space-y-1">
              <li><strong>Append</strong> - Add content to end of file</li>
              <li><strong>Overwrite</strong> - Replace entire file content</li>
              <li><strong>Edit</strong> - Modify existing content</li>
              <li><strong>Add Timestamp</strong> - Quick append with date/time</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">📖 Read Operations:</p>
            <ul className="list-disc list-inside text-gray-700 mt-1 space-y-1">
              <li>View full file content in editor</li>
              <li>Preview in file list</li>
              <li>Real-time content updates</li>
              <li>Access time tracking</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileSystemSimulator;