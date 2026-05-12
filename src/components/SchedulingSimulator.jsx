import React, { useState } from 'react';
import { FCFS } from '../algorithm/scheduling/FCFS';
import { SJN } from '../algorithm/scheduling/SJN';
import { RoundRobin } from '../algorithm/scheduling/RoundRobin';
import { PriorityScheduling } from '../algorithm/scheduling/PriorityScheduling';

const SchedulingSimulator = () => {
  const [processes, setProcesses] = useState([
    { id: 'P1', arrivalTime: 0, burstTime: 24, priority: 3 },
    { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 1 },
    { id: 'P3', arrivalTime: 0, burstTime: 3, priority: 4 },
    { id: 'P4', arrivalTime: 0, burstTime: 12, priority: 2 }
  ]);
  
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('fcfs');
  const [timeQuantum, setTimeQuantum] = useState(4);
  const [results, setResults] = useState(null);
  const [newProcess, setNewProcess] = useState({ id: '', arrivalTime: 0, burstTime: 0, priority: 1 });

  const algorithms = {
    fcfs: { name: 'First Come First Serve', icon: '🎯', func: (p) => new FCFS(p).simulate() },
    sjn: { name: 'Shortest Job Next', icon: '⚡', func: (p) => new SJN(p).simulate() },
    rr: { name: 'Round Robin', icon: '🔄', func: (p) => new RoundRobin(p, timeQuantum).simulate() },
    priority: { name: 'Priority Scheduling', icon: '⭐', func: (p) => new PriorityScheduling(p).simulate() }
  };

  const handleAddProcess = () => {
    if (newProcess.id && newProcess.burstTime > 0) {
      setProcesses([...processes, { 
        ...newProcess, 
        arrivalTime: parseInt(newProcess.arrivalTime),
        priority: parseInt(newProcess.priority)
      }]);
      setNewProcess({ id: '', arrivalTime: 0, burstTime: 0, priority: 1 });
    }
  };

  const handleRemoveProcess = (index) => {
    if (window.confirm('Remove this process?')) {
      setProcesses(processes.filter((_, i) => i !== index));
    }
  };

  const handleSimulate = () => {
    if (processes.length === 0) {
      alert('Please add at least one process');
      return;
    }
    const algorithm = algorithms[selectedAlgorithm];
    if (algorithm) {
      const result = algorithm.func(processes);
      setResults(result);
    }
  };

  // Professional Gantt Chart Component
  const GanttChart = ({ schedule }) => {
    const totalTime = Math.max(...schedule.map(s => s.finishTime));
    
    return (
      <div className="overflow-x-auto">
        <div className="min-w-full">
          {/* Time Scale Header */}
          <div className="flex mb-1">
            <div className="w-24 flex-shrink-0"></div>
            <div className="flex-1 relative">
              <div className="flex justify-between text-xs text-gray-500">
                <span>0</span>
                <span>{Math.floor(totalTime/4)}</span>
                <span>{Math.floor(totalTime/2)}</span>
                <span>{Math.floor(totalTime*3/4)}</span>
                <span>{totalTime}</span>
              </div>
            </div>
          </div>
          
          {/* Process Rows */}
          <div className="space-y-2">
            {schedule.map((item, idx) => {
              const startPercent = (item.startTime / totalTime) * 100;
              const widthPercent = ((item.finishTime - item.startTime) / totalTime) * 100;
              
              return (
                <div key={idx} className="flex items-center group">
                  <div className="w-24 flex-shrink-0 text-sm font-medium text-blue-600">
                    {item.processId}
                  </div>
                  <div className="flex-1 relative h-10 bg-gray-100 rounded-lg overflow-hidden">
                    <div 
                      className="absolute h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white text-xs font-semibold transition-all group-hover:shadow-lg"
                      style={{
                        left: `${startPercent}%`,
                        width: `${widthPercent}%`,
                        minWidth: '60px'
                      }}
                    >
                      {item.startTime} → {item.finishTime}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // Metrics Cards
  const MetricsCard = ({ title, value, color, unit }) => (
    <div className={`bg-gradient-to-br ${color} rounded-xl p-4 text-white`}>
      <p className="text-sm opacity-90">{title}</p>
      <p className="text-2xl font-bold mt-1">{value.toFixed(2)}</p>
      <p className="text-xs opacity-75 mt-1">{unit}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Add Process Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">➕ Add New Process</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <input
              type="text"
              placeholder="Process ID (e.g., P5)"
              value={newProcess.id}
              onChange={(e) => setNewProcess({ ...newProcess, id: e.target.value })}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <input
              type="number"
              placeholder="Arrival Time"
              value={newProcess.arrivalTime}
              onChange={(e) => setNewProcess({ ...newProcess, arrivalTime: parseInt(e.target.value) })}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <input
              type="number"
              placeholder="Burst Time"
              value={newProcess.burstTime}
              onChange={(e) => setNewProcess({ ...newProcess, burstTime: parseInt(e.target.value) })}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <input
              type="number"
              placeholder="Priority (1=Highest)"
              value={newProcess.priority}
              onChange={(e) => setNewProcess({ ...newProcess, priority: parseInt(e.target.value) })}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <button
              onClick={handleAddProcess}
              className="bg-blue-500 text-white rounded-lg px-4 py-2 hover:bg-blue-600 transition font-medium"
            >
              Add Process
            </button>
          </div>
        </div>
      </div>

      {/* Process List Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">📋 Process List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">ID</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Arrival Time</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Burst Time</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Priority</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {processes.map((process, index) => (
                <tr key={index} className="border-b border-gray-100 hover:bg-gray-50 transition">
                  <td className="px-6 py-3 text-sm font-medium text-blue-600">{process.id}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{process.arrivalTime}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{process.burstTime}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{process.priority}</td>
                  <td className="px-6 py-3">
                    <button
                      onClick={() => handleRemoveProcess(index)}
                      className="text-red-500 hover:text-red-700 text-sm font-medium"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {processes.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-gray-400">
                    No processes added. Click "Add Process" to start.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scheduling Configuration */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">⚙️ Scheduling Configuration</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Algorithm</label>
              <select
                value={selectedAlgorithm}
                onChange={(e) => setSelectedAlgorithm(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
              >
                <option value="fcfs">🎯 First Come First Serve (FCFS)</option>
                <option value="sjn">⚡ Shortest Job Next (SJN)</option>
                <option value="rr">🔄 Round Robin (RR)</option>
                <option value="priority">⭐ Priority Scheduling</option>
              </select>
            </div>
            
            {selectedAlgorithm === 'rr' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time Quantum</label>
                <input
                  type="number"
                  value={timeQuantum}
                  onChange={(e) => setTimeQuantum(parseInt(e.target.value))}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}
            
            <div className="flex items-end">
              <button
                onClick={handleSimulate}
                disabled={processes.length === 0}
                className={`w-full rounded-lg px-4 py-2 font-medium transition ${
                  processes.length > 0
                    ? 'bg-green-500 text-white hover:bg-green-600'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                ▶ Run Simulation
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Section */}
      {results && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-fadeIn">
          <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">📊 Simulation Results</h2>
          </div>
          
          <div className="p-6">
            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <MetricsCard 
                title="Average Waiting Time" 
                value={results.averageWaitingTime} 
                color="from-blue-500 to-blue-600"
                unit="Time Units"
              />
              <MetricsCard 
                title="Average Turnaround Time" 
                value={results.averageTurnaroundTime} 
                color="from-purple-500 to-purple-600"
                unit="Time Units"
              />
              <MetricsCard 
                title="Throughput" 
                value={results.throughput} 
                color="from-green-500 to-green-600"
                unit="Processes/Unit"
              />
            </div>

            {/* Gantt Chart */}
            <div className="mb-8">
              <h3 className="text-md font-semibold text-gray-800 mb-4">📈 Gantt Chart - Execution Timeline</h3>
              <GanttChart schedule={results.schedule} />
            </div>

            {/* Details Table */}
            <div>
              <h3 className="text-md font-semibold text-gray-800 mb-4">📋 Execution Details</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-600">Process</th>
                      <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-600">Start Time</th>
                      <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-600">Finish Time</th>
                      <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-600">Duration</th>
                      <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-600">Waiting Time</th>
                      <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-600">Turnaround Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.schedule.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="border border-gray-200 px-4 py-2 text-sm font-medium text-blue-600">{item.processId}</td>
                        <td className="border border-gray-200 px-4 py-2 text-sm">{item.startTime}</td>
                        <td className="border border-gray-200 px-4 py-2 text-sm">{item.finishTime}</td>
                        <td className="border border-gray-200 px-4 py-2 text-sm">{item.finishTime - item.startTime}</td>
                        <td className="border border-gray-200 px-4 py-2 text-sm">{item.waitingTime || '-'}</td>
                        <td className="border border-gray-200 px-4 py-2 text-sm">{item.turnaroundTime || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchedulingSimulator;