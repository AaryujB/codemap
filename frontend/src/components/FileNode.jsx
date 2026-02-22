import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { LAYER_COLORS } from '../colors';

function FileNode({ data, selected }) {
  const colors = LAYER_COLORS[data.group] || LAYER_COLORS.other;
  const isHighlighted = data.isHighlighted;
  const isTourActive = data.isTourActive;

  return (
    <div
      className="relative transition-all duration-200"
      style={{
        minWidth: 160,
        maxWidth: 240,
      }}
    >
      <Handle type="target" position={Position.Top} className="!bg-slate-500 !w-2 !h-2" />

      <div
        className={`
          rounded-lg border-2 px-3 py-2 shadow-md cursor-pointer
          transition-all duration-200
          ${selected ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''}
          ${isTourActive ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-900 scale-110' : ''}
          ${isHighlighted ? 'opacity-100' : data.dimmed ? 'opacity-30' : 'opacity-100'}
        `}
        style={{
          background: colors.bg,
          borderColor: isTourActive ? '#f59e0b' : colors.border,
        }}
      >
        {/* Layer badge */}
        <div
          className="text-[10px] font-mono font-medium uppercase tracking-wider mb-1 opacity-70"
          style={{ color: colors.text }}
        >
          {data.group}
        </div>

        {/* File name */}
        <div
          className="text-sm font-semibold truncate"
          style={{ color: colors.text }}
          title={data.fullPath}
        >
          {data.label}
        </div>

        {/* Summary preview */}
        {data.summary && (
          <div
            className="text-[11px] mt-1 line-clamp-2 leading-tight opacity-60"
            style={{ color: colors.text }}
          >
            {data.summary}
          </div>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-slate-500 !w-2 !h-2" />
    </div>
  );
}

export default memo(FileNode);
