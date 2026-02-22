import React from 'react';
import { X, FileCode, ArrowRight, Layers, Import, Package } from 'lucide-react';
import { LAYER_COLORS } from '../colors';
import ReactMarkdown from 'react-markdown';

export default function DetailPanel({ node, tourStep, onClose }) {
  if (!node && !tourStep) return null;

  const fileInfo = node?.file_info;
  const colors = fileInfo ? (LAYER_COLORS[fileInfo.layer] || LAYER_COLORS.other) : LAYER_COLORS.other;

  return (
    <div className="absolute right-0 top-0 h-full w-96 bg-surface-900/95 backdrop-blur-lg border-l border-slate-700/50 z-50 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-surface-900/95 backdrop-blur border-b border-slate-700/50 px-5 py-4 flex items-start justify-between">
        <div className="flex-1 min-w-0">
          {tourStep && (
            <div className="text-xs font-mono text-amber-400 mb-1">
              Tour Stop #{tourStep.step}
            </div>
          )}
          <h3 className="font-display font-semibold text-white text-lg truncate">
            {tourStep?.title || node?.label || 'File Details'}
          </h3>
          {fileInfo && (
            <div className="flex items-center gap-2 mt-1">
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: colors.bg, color: colors.text }}
              >
                {fileInfo.layer}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {fileInfo.language}
              </span>
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <div className="px-5 py-4 space-y-5">
        {/* Tour narration */}
        {tourStep && (
          <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-4">
            <div className="flex items-center gap-2 text-amber-400 text-sm font-medium mb-2">
              <ArrowRight size={14} />
              Tour Guide
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">
              {tourStep.narration}
            </p>
            {tourStep.highlights?.length > 0 && (
              <div className="mt-3 space-y-1">
                <div className="text-xs text-amber-400/60 uppercase tracking-wider font-medium">
                  Key things to notice:
                </div>
                {tourStep.highlights.map((h, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-slate-400">
                    <span className="text-amber-400 mt-0.5">›</span>
                    {h}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* File path */}
        {fileInfo && (
          <div>
            <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <FileCode size={12} />
              Path
            </div>
            <code className="text-sm font-mono text-slate-300 bg-surface-950 px-3 py-2 rounded-lg block break-all">
              {fileInfo.path}
            </code>
          </div>
        )}

        {/* Summary */}
        {fileInfo?.summary && (
          <div>
            <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <Layers size={12} />
              Summary
            </div>
            <div className="prose-dark text-sm">
              <ReactMarkdown>{fileInfo.summary}</ReactMarkdown>
            </div>
          </div>
        )}

        {/* Imports */}
        {fileInfo?.imports?.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <Import size={12} />
              Imports ({fileInfo.imports.length})
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {fileInfo.imports.map((imp, i) => (
                <div key={i} className="text-xs font-mono text-slate-400 bg-surface-950 px-2 py-1 rounded">
                  {imp}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Exports */}
        {fileInfo?.exports?.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <Package size={12} />
              Exports ({fileInfo.exports.length})
            </div>
            <div className="flex flex-wrap gap-1">
              {fileInfo.exports.map((exp, i) => (
                <span key={i} className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                  {exp}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* File stats */}
        {fileInfo && (
          <div className="text-xs text-slate-500 pt-4 border-t border-slate-800">
            {(fileInfo.size_bytes / 1024).toFixed(1)} KB
          </div>
        )}
      </div>
    </div>
  );
}
