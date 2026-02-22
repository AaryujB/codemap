from fastapi import APIRouter, HTTPException
from app.models.schemas import AnalyzeRequest, TaskProgress
from app.services.orchestrator import start_analysis, get_task

router = APIRouter(prefix="/api", tags=["analysis"])


@router.post("/analyze", response_model=dict)
async def analyze_repo(request: AnalyzeRequest):
    """Start analysis of a GitHub repository."""
    if not request.repo_url.startswith("https://github.com/"):
        raise HTTPException(400, "Only GitHub URLs are supported (https://github.com/...)")

    task_id = await start_analysis(request)
    return {"task_id": task_id}


@router.get("/status/{task_id}", response_model=TaskProgress)
async def get_status(task_id: str):
    """Poll task progress."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    return task
