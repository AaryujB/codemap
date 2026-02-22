import React, { useState, useEffect, useCallback } from 'react';
import RepoInput from './components/RepoInput';
import ProgressView from './components/ProgressView';
import GraphView from './components/GraphView';
import { startAnalysis, pollStatus } from './api';

const VIEWS = {
  INPUT: 'input',
  PROGRESS: 'progress',
  GRAPH: 'graph',
  ERROR: 'error',
};

export default function App() {
  const [view, setView] = useState(VIEWS.INPUT);
  const [taskId, setTaskId] = useState(null);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = useCallback(async (url, branch) => {
    try {
      setError(null);
      setView(VIEWS.PROGRESS);
      const { task_id } = await startAnalysis(url, branch);
      setTaskId(task_id);
    } catch (err) {
      setError(err.message);
      setView(VIEWS.ERROR);
    }
  }, []);

  // Poll for progress
  useEffect(() => {
    if (!taskId || view !== VIEWS.PROGRESS) return;

    const interval = setInterval(async () => {
      try {
        const s = await pollStatus(taskId);
        setStatus(s);

        if (s.status === 'complete' && s.result) {
          setResult(s.result);
          setView(VIEWS.GRAPH);
          clearInterval(interval);
        } else if (s.status === 'failed') {
          setError(s.message);
          setView(VIEWS.ERROR);
          clearInterval(interval);
        }
      } catch (err) {
        // If we get a real error (not transient network), stop polling
        if (err.message.includes('interrupted') || err.message.includes('404')) {
          setError(err.message);
          setView(VIEWS.ERROR);
          clearInterval(interval);
        }
        // Otherwise keep polling (transient network issue)
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [taskId, view]);

  const handleReset = useCallback(() => {
    setView(VIEWS.INPUT);
    setError(null);
    setTaskId(null);
    setStatus(null);
    setResult(null);
  }, []);

  if (view === VIEWS.INPUT) {
    return <RepoInput onSubmit={handleSubmit} />;
  }

  if (view === VIEWS.PROGRESS && status) {
    return <ProgressView status={status} />;
  }

  if (view === VIEWS.PROGRESS) {
    return (
      <ProgressView
        status={{ status: 'pending', progress: 0, message: 'Connecting...' }}
      />
    );
  }

  if (view === VIEWS.GRAPH && result) {
    return <GraphView result={result} onReset={handleReset} />;
  }

  if (view === VIEWS.ERROR) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 max-w-md text-center">
          <h2 className="text-xl font-display font-semibold text-red-400 mb-2">
            Analysis Failed
          </h2>
          <p className="text-slate-400 text-sm mb-6">{error}</p>
          <button
            onClick={() => {
              setView(VIEWS.INPUT);
              setError(null);
              setTaskId(null);
              setStatus(null);
            }}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return null;
}
