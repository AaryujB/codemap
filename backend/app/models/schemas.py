from __future__ import annotations
from pydantic import BaseModel
from enum import Enum


class AnalyzeRequest(BaseModel):
    repo_url: str  # GitHub URL like https://github.com/user/repo
    branch: str = "main"


class FileInfo(BaseModel):
    path: str
    language: str
    size_bytes: int
    imports: list[str] = []
    exports: list[str] = []
    summary: str = ""
    layer: str = ""  # e.g. "router", "service", "model", "util", "config", "entry"


class DependencyEdge(BaseModel):
    source: str  # file path
    target: str  # file path
    import_name: str = ""


class GraphNode(BaseModel):
    id: str
    label: str
    file_info: FileInfo
    x: float = 0
    y: float = 0
    group: str = ""


class GraphEdge(BaseModel):
    source: str
    target: str
    label: str = ""


class TourStep(BaseModel):
    step: int
    file_path: str
    title: str
    narration: str
    highlights: list[str] = []  # key things to notice


class AnalysisResult(BaseModel):
    repo_name: str
    file_count: int
    files: list[FileInfo]
    nodes: list[GraphNode]
    edges: list[GraphEdge]
    architecture_summary: str = ""
    tour: list[TourStep] = []
    layers: dict[str, list[str]] = {}  # layer_name -> [file_paths]


class TaskStatus(str, Enum):
    pending = "pending"
    cloning = "cloning"
    analyzing = "analyzing"
    summarizing = "summarizing"
    generating_tour = "generating_tour"
    complete = "complete"
    failed = "failed"


class TaskProgress(BaseModel):
    task_id: str
    status: TaskStatus
    progress: float = 0.0  # 0-100
    message: str = ""
    result: AnalysisResult | None = None
