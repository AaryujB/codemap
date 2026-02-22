import React, { useState } from 'react';
import { GitBranch, Loader2, ArrowRight } from 'lucide-react';

export default function RepoInput({ onSubmit, loading }) {
  const [url, setUrl] = useState('');
  const [branch, setBranch] = useState('main');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (url.trim()) onSubmit(url.trim(), branch.trim());
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      {/* Hero */}
      <div className="text-center mb-12 max-w-2xl">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium mb-6">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          AI-Powered Codebase Analysis
        </div>

        <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight mb-4">
          <span className="bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            CodeMap
          </span>
        </h1>

        <p className="text-slate-400 text-lg leading-relaxed max-w-lg mx-auto">
          Paste a GitHub repo URL and let AI map the architecture, visualize dependencies,
          and generate a guided tour of the codebase.
        </p>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="w-full max-w-xl space-y-4">
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
            <GitBranch size={20} />
          </div>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/user/repo"
            className="w-full pl-12 pr-4 py-4 bg-surface-900 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/25 font-mono text-sm transition-colors"
            disabled={loading}
            required
          />
        </div>

        <div className="flex gap-3">
          <input
            type="text"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="Branch (default: main)"
            className="flex-1 px-4 py-3 bg-surface-900 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-slate-600 font-mono text-sm transition-colors"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-semibold rounded-xl transition-colors flex items-center gap-2"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                Analyze <ArrowRight size={18} />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Example repos */}
      <div className="mt-8 text-sm text-slate-500">
        <span>Try: </span>
        {[
          'https://github.com/tiangolo/fastapi',
          'https://github.com/expressjs/express',
        ].map((example) => (
          <button
            key={example}
            onClick={() => setUrl(example)}
            className="text-slate-400 hover:text-emerald-400 underline underline-offset-2 mx-2 transition-colors"
          >
            {example.split('/').slice(-2).join('/')}
          </button>
        ))}
      </div>
    </div>
  );
}
