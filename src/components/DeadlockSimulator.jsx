import React, { useState } from 'react';
import { BankersAlgorithm } from '../algorithm/deadlock/BankersAlgorithm';
import { DeadlockDetection } from '../algorithm/deadlock/DeadlockDetection';

const DeadlockSimulator = () => {
  const [numProcesses, setNumProcesses] = useState(3);
  const [numResources, setNumResources] = useState(3);
  const [available, setAvailable] = useState([3, 3, 2]);
  const [allocation, setAllocation] = useState([
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 2]
  ]);
  const [max, setMax] = useState([
    [7, 5, 3],
    [3, 2, 2],
    [9, 0, 2]
  ]);
  const [results, setResults] = useState(null);
  const [selectedProcess, setSelectedProcess] = useState(0);
  const [requestVector, setRequestVector] = useState([0, 0, 0]);

  // Calculate Need Matrix
  const calculateNeed = () => {
    return max.map((row, i) => row.map((val, j) => val - allocation[i][j]));
  };

  // Resource Allocation Table (Gantt-style)
  const ResourceTable = () => {
    const need = calculateNeed();
    
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="border border-gray-300 px-4 py-2 text-left">Process</th>
              <th className="border border-gray-300 px-4 py-2 text-center" colSpan={numResources}>
                Allocation
              </th>
              <th className="border border-gray-300 px-4 py-2 text-center" colSpan={numResources}>
                Max Need
              </th>
              <th className="border border-gray-300 px-4 py-2 text-center" colSpan={numResources}>
                Still Needs
              </th>
            </tr>
            <tr>
              <th className="border border-gray-300 px-4 py-2"></th>
              {Array.from({ length: numResources }, (_, i) => (
                <th key={`alloc-${i}`} className="border border-gray-300 px-3 py-2 text-center text-sm">R{i}</th>
              ))}
              {Array.from({ length: numResources }, (_, i) => (
                <th key={`max-${i}`} className="border border-gray-300 px-3 py-2 text-center text-sm">R{i}</th>
              ))}
              {Array.from({ length: numResources }, (_, i) => (
                <th key={`need-${i}`} className="border border-gray-300 px-3 py-2 text-center text-sm">R{i}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: numProcesses }, (_, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="border border-gray-300 px-4 py-2 font-medium text-blue-600">P{i}</td>
                {allocation[i].map((val, j) => (
                  <td key={`alloc-${i}-${j}`} className="border border-gray-300 px-3 py-2 text-center">
                    {val}
                  </td>
                ))}
                {max[i].map((val, j) => (
                  <td key={`max-${i}-${j}`} className="border border-gray-300 px-3 py-2 text-center">
                    {val}
                  </td>
                ))}
                {need[i].map((val, j) => (
                  <td key={`need-${i}-${j}`} className="border border-gray-300 px-3 py-2 text-center font-semibold">
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Available Resources Bar Chart
  const AvailableResourcesBar = () => {
    const total = allocation.reduce((sum, row) => 
      row.map((val, j) => (sum[j] || 0) + val), 
      new Array(numResources).fill(0)
    );
    
    return (
      <div className="space-y-3">
        {Array.from({ length: numResources }, (_, i) => {
          const used = allocation.reduce((sum, row) => sum + row[i], 0);
          const totalRes = used + available[i];
          const usedPercent = totalRes > 0 ? (used / totalRes) * 100 : 0;
          
          return (
            <div key={i}>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-gray-700">Resource R{i}</span>
                <span className="text-gray-600">
                  Used: {used} / {totalRes} | Available: {available[i]}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden">
                <div 
                  className="bg-blue-500 h-full flex items-center justify-end pr-2 text-white text-xs font-semibold"
                  style={{ width: `${usedPercent}%` }}
                >
                  {usedPercent > 15 && `${Math.round(usedPercent)}% Used`}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Safe Sequence Visualization
  const SafeSequenceChart = ({ sequence }) => {
    if (!sequence || sequence.length === 0) return null;
    
    return (
      <div className="mt-4">
        <div className="text-sm font-semibold text-gray-700 mb-2">Safe Execution Order:</div>
        <div className="flex items-center gap-2 flex-wrap">
          {sequence.map((p, idx) => (
            <React.Fragment key={idx}>
              <div className="bg-green-500 text-white px-4 py-2 rounded-lg font-semibold">
                P{p}
              </div>
              {idx < sequence.length - 1 && (
                <span className="text-gray-400 text-xl">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  };

  // Deadlock Visualization
  const DeadlockVisualization = ({ deadlockedProcesses }) => {
    if (!deadlockedProcesses || deadlockedProcesses.length === 0) return null;
    
    return (
      <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="text-sm font-semibold text-red-700 mb-2">Deadlocked Processes:</div>
        <div className="flex gap-2">
          {deadlockedProcesses.map(p => (
            <div key={p} className="bg-red-500 text-white px-3 py-1 rounded-lg font-semibold">
              P{p}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Handle Banker's Algorithm
  const handleCheckSafety = () => {
    const banker = new BankersAlgorithm(available, max, allocation);
    const safety = banker.isSafe();
    
    setResults({
      type: 'Safety Check',
      safe: safety.safe,
      sequence: safety.sequence,
      message: safety.safe 
        ? '✓ System is in a SAFE state - No deadlock will occur'
        : '✗ System is in an UNSAFE state - Deadlock may occur!',
      deadlockedProcesses: safety.safe ? [] : [0, 1, 2] // Example
    });
  };

  // Handle Resource Request
  const handleRequest = () => {
    const banker = new BankersAlgorithm(available, max, allocation);
    const request = banker.requestResources(selectedProcess, requestVector);
    
    setResults({
      type: 'Resource Request',
      success: request.success,
      message: request.message,
      sequence: request.sequence
    });
    
    if (request.success) {
      setAllocation(banker.allocation);
      setAvailable(banker.available);
    }
  };

  // Handle Deadlock Detection
  const handleDetectDeadlock = () => {
    const request = [];
    for (let i = 0; i < numProcesses; i++) {
      request[i] = [];
      for (let j = 0; j < numResources; j++) {
        request[i][j] = Math.max(0, max[i][j] - allocation[i][j]);
      }
    }
    
    const detector = new DeadlockDetection(available, allocation, request);
    const detection = detector.detect();
    
    setResults({
      type: 'Deadlock Detection',
      deadlockDetected: detection.deadlockDetected,
      deadlockedProcesses: detection.deadlockedProcesses,
      message: detection.message
    });
  };

  // Handle Deadlock Resolution
  const handleResolveDeadlock = () => {
    const request = [];
    for (let i = 0; i < numProcesses; i++) {
      request[i] = [];
      for (let j = 0; j < numResources; j++) {
        request[i][j] = Math.max(0, max[i][j] - allocation[i][j]);
      }
    }
    
    const detector = new DeadlockDetection(available, allocation, request);
    const resolution = detector.resolveDeadlock();
    
    setResults({
      type: 'Deadlock Resolution',
      ...resolution
    });
  };

  // Helper to update matrix values
  const updateAllocation = (i, j, value) => {
    const newAllocation = [...allocation];
    newAllocation[i][j] = parseInt(value) || 0;
    setAllocation(newAllocation);
  };

  const updateMax = (i, j, value) => {
    const newMax = [...max];
    newMax[i][j] = parseInt(value) || 0;
    setMax(newMax);
  };

  const updateAvailable = (j, value) => {
    const newAvailable = [...available];
    newAvailable[j] = parseInt(value) || 0;
    setAvailable(newAvailable);
  };

  return (
    <div className="space-y-6">
      {/* Resource Allocation Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="bg-gray-50 border-b px-6 py-3">
          <h2 className="text-lg font-semibold text-gray-800">Resource Allocation Table</h2>
          <p className="text-sm text-gray-600 mt-1">Current state of all processes and resources</p>
        </div>
        
        <div className="p-6">
          <ResourceTable />
        </div>
      </div>

      {/* Available Resources Visualization */}
      <div className="bg-white rounded-lg shadow">
        <div className="bg-gray-50 border-b px-6 py-3">
          <h2 className="text-lg font-semibold text-gray-800">Available Resources</h2>
        </div>
        
        <div className="p-6">
          <AvailableResourcesBar />
          
          {/* Available Inputs */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            {available.map((val, idx) => (
              <div key={idx}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Available R{idx}
                </label>
                <input
                  type="number"
                  value={val}
                  onChange={(e) => updateAvailable(idx, e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Configuration Section */}
      <div className="bg-white rounded-lg shadow">
        <div className="bg-gray-50 border-b px-6 py-3">
          <h2 className="text-lg font-semibold text-gray-800">Configuration & Controls</h2>
        </div>
        
        <div className="p-6">
          {/* Resource Request Section */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-md font-semibold text-gray-700 mb-3">Simulate Resource Request</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Process</label>
                <select
                  value={selectedProcess}
                  onChange={(e) => setSelectedProcess(parseInt(e.target.value))}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                >
                  {Array.from({ length: numProcesses }, (_, i) => (
                    <option key={i} value={i}>P{i}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Request Vector</label>
                <div className="flex gap-2">
                  {requestVector.map((val, idx) => (
                    <input
                      key={idx}
                      type="number"
                      placeholder={`R${idx}`}
                      value={val}
                      onChange={(e) => {
                        const newRequest = [...requestVector];
                        newRequest[idx] = parseInt(e.target.value) || 0;
                        setRequestVector(newRequest);
                      }}
                      className="flex-1 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={handleRequest}
              className="w-full bg-blue-500 text-white rounded px-4 py-2 hover:bg-blue-600 transition"
            >
              Request Resources
            </button>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              onClick={handleCheckSafety}
              className="bg-green-500 text-white rounded px-4 py-2 hover:bg-green-600 transition font-semibold"
            >
              🔒 Check Safety (Banker's Algorithm)
            </button>
            <button
              onClick={handleDetectDeadlock}
              className="bg-yellow-500 text-white rounded px-4 py-2 hover:bg-yellow-600 transition font-semibold"
            >
              🔍 Detect Deadlock
            </button>
            <button
              onClick={handleResolveDeadlock}
              className="bg-red-500 text-white rounded px-4 py-2 hover:bg-red-600 transition font-semibold"
            >
              🛠️ Resolve Deadlock
            </button>
          </div>
        </div>
      </div>

      {/* Results Section */}
      {results && (
        <div className={`rounded-lg shadow overflow-hidden ${
          results.safe === true || results.success === true 
            ? 'bg-green-50 border border-green-200'
            : results.safe === false || results.success === false || results.deadlockDetected
            ? 'bg-red-50 border border-red-200'
            : 'bg-white'
        }`}>
          <div className="p-6">
            {/* Message */}
            <div className="flex items-start gap-3">
              <div className="text-2xl">
                {results.safe === true || results.success === true ? '✅' : 
                 results.safe === false || results.success === false || results.deadlockDetected ? '⚠️' : 'ℹ️'}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-800">{results.message}</p>
                
                {/* Safe Sequence */}
                {results.sequence && results.sequence.length > 0 && (
                  <SafeSequenceChart sequence={results.sequence} />
                )}
                
                {/* Deadlocked Processes */}
                {results.deadlockedProcesses && results.deadlockedProcesses.length > 0 && (
                  <DeadlockVisualization deadlockedProcesses={results.deadlockedProcesses} />
                )}

                {/* Resolution Steps */}
                {results.resolutionSteps && (
                  <div className="mt-4">
                    <div className="text-sm font-semibold text-gray-700 mb-2">Resolution Steps:</div>
                    <div className="space-y-2">
                      {results.resolutionSteps.map((step, idx) => (
                        <div key={idx} className="bg-red-100 border border-red-200 rounded p-2 text-sm">
                          {step.message}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Information Panel */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-md font-semibold text-blue-800 mb-2">📖 About Deadlock Management</h3>
        <div className="text-sm text-blue-700 space-y-1">
          <p><strong>Banker's Algorithm:</strong> Checks if system is in safe state by finding a safe sequence of process execution.</p>
          <p><strong>Deadlock Detection:</strong> Identifies if deadlock has occurred by analyzing resource allocation and requests.</p>
          <p><strong>Deadlock Resolution:</strong> Resolves deadlock by terminating processes and releasing their resources.</p>
          <p className="mt-2"><strong>Safe State:</strong> There exists a sequence where all processes can complete without deadlock.</p>
          <p><strong>Unsafe State:</strong> Deadlock may occur, but not guaranteed.</p>
        </div>
      </div>
    </div>
  );
};

export default DeadlockSimulator;