"""Build and layout the dependency graph for visualization."""

import networkx as nx
from app.models.schemas import FileInfo, DependencyEdge, GraphNode, GraphEdge


LAYER_COLORS = {
    "entry": "#ef4444",      # red
    "router": "#f97316",     # orange
    "middleware": "#eab308",  # yellow
    "service": "#22c55e",    # green
    "model": "#3b82f6",      # blue
    "database": "#8b5cf6",   # purple
    "config": "#6b7280",     # gray
    "util": "#06b6d4",       # cyan
    "test": "#a855f7",       # violet
    "other": "#9ca3af",      # light gray
}


def build_graph(
    files: list[FileInfo],
    edges: list[DependencyEdge],
) -> tuple[list[GraphNode], list[GraphEdge], dict[str, list[str]]]:
    """Build a layouted graph from files and dependency edges."""
    G = nx.DiGraph()

    # Add nodes
    for f in files:
        G.add_node(f.path, file_info=f)

    # Add edges
    graph_edges = []
    for edge in edges:
        if edge.source in G.nodes and edge.target in G.nodes:
            G.add_edge(edge.source, edge.target)
            graph_edges.append(GraphEdge(
                source=edge.source,
                target=edge.target,
                label=edge.import_name,
            ))

    # Layout using networkx — hierarchical-ish layout
    # Use spring layout as a starting point
    if len(G.nodes) > 0:
        try:
            # Try hierarchical layout for DAGs
            if nx.is_directed_acyclic_graph(G):
                # Use topological generations for Y positioning
                pos = {}
                for gen_idx, generation in enumerate(nx.topological_generations(G)):
                    for node_idx, node in enumerate(sorted(generation)):
                        pos[node] = (node_idx * 250, gen_idx * 200)
            else:
                pos = nx.spring_layout(G, k=3, iterations=50, seed=42, scale=500)
                # Convert to pixel coordinates
                pos = {k: (v[0] * 1, v[1] * 1) for k, v in pos.items()}
        except Exception:
            pos = nx.spring_layout(G, k=3, iterations=50, seed=42, scale=500)
    else:
        pos = {}

    # Build nodes
    graph_nodes = []
    layers: dict[str, list[str]] = {}

    for f in files:
        x, y = pos.get(f.path, (0, 0))
        layer = f.layer or "other"

        if layer not in layers:
            layers[layer] = []
        layers[layer].append(f.path)

        graph_nodes.append(GraphNode(
            id=f.path,
            label=f.path.split("/")[-1],  # just filename for label
            file_info=f,
            x=float(x),
            y=float(y),
            group=layer,
        ))

    return graph_nodes, graph_edges, layers
