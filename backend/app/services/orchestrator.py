"""Orchestrate the full analysis pipeline."""

import uuid
import asyncio
import tempfile
import shutil
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from app.models.schemas import (
    AnalyzeRequest, AnalysisResult, TaskProgress, TaskStatus,
)
from app.analysis.repo_walker import clone_repo, walk_files
from app.analysis.parser import build_dependency_graph, classify_file_layer
from app.analysis.graph_builder import build_graph
from app.analysis.ai_summarizer import (
    summarize_files, generate_architecture_summary, generate_tour,
)

# In-memory task store (swap for Redis/DB in production)
tasks: dict[str, TaskProgress] = {}
executor = ThreadPoolExecutor(max_workers=4)


def _run_analysis(task_id: str, request: AnalyzeRequest):
    """Run the full analysis pipeline (blocking, runs in thread)."""
    tmp_dir = None
    try:
        # Step 1: Clone into a temp directory OUTSIDE the project tree
        # so uvicorn --reload doesn't detect changes and restart
        tasks[task_id].status = TaskStatus.cloning
        tasks[task_id].message = "Cloning repository..."
        tasks[task_id].progress = 10

        tmp_dir = Path(tempfile.mkdtemp(prefix="codemap_"))
        repo_path = clone_repo(request.repo_url, request.branch, clone_dir=tmp_dir)
        repo_name = request.repo_url.rstrip("/").split("/")[-1].replace(".git", "")

        # Step 2: Walk & Parse
        tasks[task_id].status = TaskStatus.analyzing
        tasks[task_id].message = "Analyzing file structure and dependencies..."
        tasks[task_id].progress = 30

        files = walk_files(repo_path)

        # Classify layers
        for f in files:
            f.layer = classify_file_layer(f.path, f.language)

        # Build dependency graph
        files, dep_edges = build_dependency_graph(files, repo_path)

        # Build visual graph
        nodes, graph_edges, layers = build_graph(files, dep_edges)

        tasks[task_id].progress = 50

        # Step 3: AI Summarization
        tasks[task_id].status = TaskStatus.summarizing
        tasks[task_id].message = "AI is reading and summarizing code..."
        tasks[task_id].progress = 60

        files = summarize_files(files, repo_path, repo_name)

        # Update nodes with summaries
        file_map = {f.path: f for f in files}
        for node in nodes:
            if node.id in file_map:
                node.file_info = file_map[node.id]

        # Architecture summary
        architecture_summary = generate_architecture_summary(
            files, graph_edges, repo_name, layers
        )
        tasks[task_id].progress = 80

        # Step 4: Tour
        tasks[task_id].status = TaskStatus.generating_tour
        tasks[task_id].message = "Generating guided tour..."

        tour = generate_tour(files, graph_edges, repo_name, architecture_summary)
        tasks[task_id].progress = 95

        # Done
        result = AnalysisResult(
            repo_name=repo_name,
            file_count=len(files),
            files=files,
            nodes=nodes,
            edges=graph_edges,
            architecture_summary=architecture_summary,
            tour=tour,
            layers=layers,
        )

        tasks[task_id].status = TaskStatus.complete
        tasks[task_id].progress = 100
        tasks[task_id].message = "Analysis complete!"
        tasks[task_id].result = result

    except Exception as e:
        tasks[task_id].status = TaskStatus.failed
        tasks[task_id].message = f"Error: {str(e)}"
        tasks[task_id].progress = 0
    finally:
        # Clean up temp directory
        if tmp_dir and tmp_dir.exists():
            try:
                shutil.rmtree(tmp_dir)
            except Exception:
                pass


async def start_analysis(request: AnalyzeRequest) -> str:
    """Start analysis in background, return task ID."""
    task_id = str(uuid.uuid4())
    tasks[task_id] = TaskProgress(
        task_id=task_id,
        status=TaskStatus.pending,
        message="Starting analysis...",
    )

    loop = asyncio.get_event_loop()
    loop.run_in_executor(executor, _run_analysis, task_id, request)

    return task_id


def get_task(task_id: str) -> TaskProgress | None:
    return tasks.get(task_id)