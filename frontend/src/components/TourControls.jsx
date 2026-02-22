import React from 'react';
import { Play, Pause, SkipForward, SkipBack, X, Map } from 'lucide-react';

export default function TourControls({
  tour,
  currentStep,
  isPlaying,
  onPlay,
  onPause,
  onNext,
  onPrev,
  onStop,
  onStart,
}) {
  if (!tour?.length) return null;

  // Tour not started
  if (currentStep < 0) {
    return (
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50">
        <button
          onClick={onStart}
          className="flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-black font-semibold rounded-xl shadow-lg shadow-amber-500/25 transition-all hover:scale-105"
        >
          <Map size={18} />
          Start Guided Tour ({tour.length} stops)
        </button>
      </div>
    );
  }

  const step = tour[currentStep];

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-surface-900/95 backdrop-blur-lg border border-slate-700/50 rounded-2xl px-5 py-3 shadow-2xl">
      {/* Step counter */}
      <div className="text-xs font-mono text-amber-400 min-w-[60px]">
        {currentStep + 1} / {tour.length}
      </div>

      {/* Title */}
      <div className="text-sm text-white font-medium truncate max-w-[200px]">
        {step?.title}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1 ml-4">
        <button
          onClick={onPrev}
          disabled={currentStep <= 0}
          className="p-2 text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
        >
          <SkipBack size={16} />
        </button>
        <button
          onClick={isPlaying ? onPause : onPlay}
          className="p-2 text-amber-400 hover:text-amber-300 transition-colors"
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <button
          onClick={onNext}
          disabled={currentStep >= tour.length - 1}
          className="p-2 text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
        >
          <SkipForward size={16} />
        </button>
      </div>

      {/* Close */}
      <button
        onClick={onStop}
        className="p-2 text-slate-500 hover:text-white transition-colors ml-2"
      >
        <X size={16} />
      </button>
    </div>
  );
}
