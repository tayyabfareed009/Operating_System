import React, { useState } from 'react';
import SchedulingSimulator from './SchedulingSimulator';
import DeadlockSimulator from './DeadlockSimulator';
import MemorySimulator from './MemorySimulater';
import FileSystemSimulator from './FileSystemSimulater';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('scheduling');
  const [showHelp, setShowHelp] = useState(false);

  const tabs = [
    { id: 'scheduling', name: 'Process Scheduling', icon: '⚙️', description: 'CPU scheduling algorithm visualization' },
    { id: 'deadlock', name: 'Deadlock Management', icon: '🔒', description: 'Banker\'s algorithm & deadlock handling' },
    { id: 'memory', name: 'Memory Management', icon: '💾', description: 'Memory allocation & page replacement' },
    { id: 'filesystem', name: 'File System', icon: '📁', description: 'File allocation & management' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Top Header Bar */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center space-x-3">
              <div className="text-3xl">🖥️</div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  Operating System Simulation Tool
                </h1>
                <p className="text-sm text-gray-500">
                  Complete simulation of OS core components
                </p>
              </div>
            </div>
            
            <button
              onClick={() => setShowHelp(!showHelp)}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition"
            >
              <span className="text-xl mr-1">❓</span>
              Help
            </button>
          </div>
        </div>
      </div>

      {/* Help Panel */}
      {showHelp && (
        <div className="bg-blue-50 border-b border-blue-200">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-md font-semibold text-blue-800 mb-2">Quick Guide</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700">
                  <div>
                    <p><strong>📊 Process Scheduling:</strong> Add processes, choose algorithm, view Gantt chart</p>
                    <p><strong>🔒 Deadlock Management:</strong> Check system safety, detect and resolve deadlocks</p>
                  </div>
                  <div>
                    <p><strong>💾 Memory Management:</strong> Allocate memory, view memory map, page replacement</p>
                    <p><strong>📁 File System:</strong> Create/delete files, different allocation strategies</p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowHelp(false)}
                className="text-blue-600 hover:text-blue-800"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="container mx-auto px-6 py-6">
        {/* Tab Navigation - Professional Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                relative p-4 rounded-xl text-left transition-all duration-200
                ${activeTab === tab.id 
                  ? 'bg-white shadow-lg border-2 border-blue-500 scale-105' 
                  : 'bg-white/80 hover:bg-white hover:shadow-md border border-gray-200'
                }
              `}
            >
              <div className="flex items-center space-x-3">
                <div className="text-2xl">{tab.icon}</div>
                <div>
                  <h3 className={`font-semibold ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-700'}`}>
                    {tab.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">{tab.description}</p>
                </div>
              </div>
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-b-xl"></div>
              )}
            </button>
          ))}
        </div>

        {/* Active Module Display */}
        <div className="transition-all duration-300">
          {activeTab === 'scheduling' && <SchedulingSimulator />}
          {activeTab === 'deadlock' && <DeadlockSimulator />}
          {activeTab === 'memory' && <MemorySimulator />}
          {activeTab === 'filesystem' && <FileSystemSimulator />}
        </div>

        {/* Footer Status Bar */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center space-x-4">
              <span>✅ System Ready</span>
              <span>🟢 Active Module: {tabs.find(t => t.id === activeTab)?.name}</span>
            </div>
            <div>
              <span>📊 OS Simulation Tool v1.0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;