import React from 'react';
import { Loader2, GitBranch, Search, Brain, Map } from 'lucide-react';

const STATUS_CONFIG = {
  pending: { icon: Loader2, label: 'Starting up...', color: 'text-slate-400' },
  cloning: { icon: GitBranch, label: 'Cloning repository...', color: 'text-blue-400' },
  analyzing: { icon: Search, label: 'Analyzing dependencies...', color: 'text-amber-400' },
  summarizing: { icon: Brain, label: 'AI reading code...', color: 'text-purple-400' },
  generating_tour: { icon: Map, label: 'Generating tour...', color: 'text-emerald-400' },
};

export default function ProgressView({ status }) {
  const config = STATUS_CONFIG[status.status] || STATUS_CONFIG.pending;
  const Icon = config.icon;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md">
        {/* Spinning icon */}
        <div className="flex justify-center mb-8">
          <div className={`${config.color}`}>
            <Icon size={48} className={status.status !== 'pending' ? '' : 'animate-spin'} />
          </div>
        </div>

        {/* Status label */}
        <h2 className="text-xl font-display font-semibold text-center mb-2 text-white">
          {config.label}
        </h2>
        <p className="text-sm text-slate-400 text-center mb-8">
          {status.message}
        </p>

        {/* Progress bar */}
        <div className="w-full bg-surface-900 rounded-full h-2 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out bg-gradient-to-r from-emerald-500 to-cyan-500"
            style={{ width: `${status.progress}%` }}
          />
        </div>
        <div className="text-right mt-2 text-xs text-slate-500 font-mono">
          {Math.round(status.progress)}%
        </div>

        {/* Step indicators */}
        <div className="mt-8 space-y-3">
          {Object.entries(STATUS_CONFIG).map(([key, conf]) => {
            const StepIcon = conf.icon;
            const isActive = status.status === key;
            const isDone = status.progress > getThreshold(key);
            return (
              <div
                key={key}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-all ${
                  isActive ? 'bg-surface-900 border border-slate-700' : ''
                } ${isDone && !isActive ? 'opacity-40' : ''}`}
              >
                <StepIcon
                  size={16}
                  className={`${isActive ? conf.color + ' animate-pulse' : isDone ? 'text-emerald-600' : 'text-slate-600'}`}
                />
                <span className={`text-sm ${isActive ? 'text-white font-medium' : 'text-slate-500'}`}>
                  {conf.label}
                </span>
                {isDone && !isActive && (
                  <span className="ml-auto text-emerald-600 text-xs">Done</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function getThreshold(status) {
  const thresholds = { pending: 5, cloning: 20, analyzing: 45, summarizing: 75, generating_tour: 90 };
  return thresholds[status] || 0;
}
