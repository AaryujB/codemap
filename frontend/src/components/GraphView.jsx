import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from 'reactflow';
import 'reactflow/dist/style.css';

import FileNode from './FileNode';
import DetailPanel from './DetailPanel';
import TourControls from './TourControls';
import ArchitecturePanel from './ArchitecturePanel';
import { LAYER_COLORS } from '../colors';
import { ArrowLeft, GitBranch } from 'lucide-react';

const nodeTypes = { fileNode: FileNode };

export default function GraphView({ result, onReset }) {
  const { nodes: apiNodes, edges: apiEdges, tour, architecture_summary, layers, file_count } = result;

  // Tour state
  const [tourStep, setTourStep] = useState(-1); // -1 = not started
  const [isPlaying, setIsPlaying] = useState(false);
  const playTimerRef = useRef(null);

  // Selected node for detail panel
  const [selectedNode, setSelectedNode] = useState(null);

  // Convert API data to React Flow format
  const initialNodes = useMemo(() => {
    return apiNodes.map((n) => ({
      id: n.id,
      type: 'fileNode',
      position: { x: n.x, y: n.y },
      data: {
        label: n.label,
        fullPath: n.id,
        group: n.group,
        summary: n.file_info?.summary || '',
        file_info: n.file_info,
        isHighlighted: false,
        isTourActive: false,
        dimmed: false,
      },
    }));
  }, [apiNodes]);

  const initialEdges = useMemo(() => {
    return apiEdges.map((e, i) => ({
      id: `e-${i}`,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: false,
      style: { stroke: '#475569', strokeWidth: 1.5 },
      labelStyle: { fontSize: 10, fill: '#64748b' },
    }));
  }, [apiEdges]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update nodes when tour step changes
  useEffect(() => {
    if (tourStep < 0 || !tour?.length) {
      // Reset all nodes
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          data: { ...n.data, isTourActive: false, dimmed: false, isHighlighted: false },
        }))
      );
      return;
    }

    const currentTourFile = tour[tourStep]?.file_path;
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: {
          ...n.data,
          isTourActive: n.id === currentTourFile,
          dimmed: n.id !== currentTourFile,
          isHighlighted: n.id === currentTourFile,
        },
      }))
    );

    // Also select the node for the detail panel
    const matchingNode = apiNodes.find((n) => n.id === currentTourFile);
    if (matchingNode) {
      setSelectedNode(matchingNode);
    }
  }, [tourStep, tour, apiNodes, setNodes]);

  // Auto-play timer
  useEffect(() => {
    if (isPlaying && tour?.length) {
      playTimerRef.current = setInterval(() => {
        setTourStep((prev) => {
          if (prev >= tour.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 5000);
    }
    return () => clearInterval(playTimerRef.current);
  }, [isPlaying, tour]);

  const onNodeClick = useCallback(
    (_, node) => {
      const apiNode = apiNodes.find((n) => n.id === node.id);
      setSelectedNode(apiNode || null);
    },
    [apiNodes]
  );

  const currentTourStep = tourStep >= 0 && tour?.[tourStep] ? tour[tourStep] : null;

  return (
    <div className="w-full h-screen relative">
      {/* Top nav bar */}
      <div className="absolute top-0 left-0 right-0 z-50 h-12 bg-surface-950/90 backdrop-blur-md border-b border-slate-800 flex items-center px-4 gap-4">
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors text-sm"
        >
          <ArrowLeft size={16} />
          New Repo
        </button>
        <div className="w-px h-5 bg-slate-700" />
        <div className="flex items-center gap-2 text-sm">
          <GitBranch size={14} className="text-emerald-400" />
          <span className="font-display font-semibold text-white">{result.repo_name}</span>
          <span className="text-slate-500 font-mono text-xs">{result.file_count} files</span>
        </div>
      </div>

      <div className="pt-12 h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: 'smoothstep',
          style: { stroke: '#475569' },
        }}
      >
        <Background color="#1e293b" gap={24} size={1} />
        <Controls className="!bg-surface-900 !border-slate-700 !shadow-xl [&>button]:!bg-surface-900 [&>button]:!border-slate-700 [&>button]:!text-slate-400 [&>button:hover]:!bg-surface-800" />
        <MiniMap
          nodeColor={(n) => {
            const c = LAYER_COLORS[n.data?.group];
            return c?.border || '#6b7280';
          }}
          maskColor="rgba(2, 6, 23, 0.85)"
          className="!bg-surface-900 !border-slate-700"
        />
      </ReactFlow>
      </div>

      {/* Architecture Overview */}
      <ArchitecturePanel
        summary={architecture_summary}
        layers={layers}
        fileCount={file_count}
      />

      {/* Tour Controls */}
      <TourControls
        tour={tour}
        currentStep={tourStep}
        isPlaying={isPlaying}
        onStart={() => setTourStep(0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onNext={() => setTourStep((p) => Math.min(p + 1, tour.length - 1))}
        onPrev={() => setTourStep((p) => Math.max(p - 1, 0))}
        onStop={() => {
          setTourStep(-1);
          setIsPlaying(false);
          setSelectedNode(null);
        }}
      />

      {/* Detail Panel */}
      <DetailPanel
        node={selectedNode}
        tourStep={currentTourStep}
        onClose={() => {
          setSelectedNode(null);
          if (tourStep >= 0) setTourStep(-1);
        }}
      />
    </div>
  );
}
