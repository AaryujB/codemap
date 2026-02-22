import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { LAYER_COLORS } from '../colors';

export default function ArchitecturePanel({ summary, layers, fileCount }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="absolute top-16 left-4 z-40 w-80">
      <div className="bg-surface-900/95 backdrop-blur-lg border border-slate-700/50 rounded-xl overflow-hidden shadow-2xl">
        {/* Header - always visible */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-800/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="text-emerald-400" />
            <span className="font-display font-semibold text-white text-sm">
              Architecture Overview
            </span>
            <span className="text-xs text-slate-500 font-mono">
              {fileCount} files
            </span>
          </div>
          {expanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
        </button>

        {/* Expandable content */}
        {expanded && (
          <div className="border-t border-slate-700/50 px-4 py-4 max-h-[60vh] overflow-y-auto">
            {/* Layer legend */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {Object.entries(layers).map(([layer, files]) => {
                const colors = LAYER_COLORS[layer] || LAYER_COLORS.other;
                return (
                  <span
                    key={layer}
                    className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                    style={{ background: colors.bg, color: colors.text }}
                  >
                    {layer} ({files.length})
                  </span>
                );
              })}
            </div>

            {/* Summary */}
            <div className="prose-dark text-sm">
              <ReactMarkdown>{summary}</ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
