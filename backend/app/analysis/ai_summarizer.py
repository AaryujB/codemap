"""AI-powered code summarization and tour generation using Claude."""

import json
import anthropic
from pathlib import Path
from app.config import settings
from app.models.schemas import FileInfo, TourStep, GraphNode, GraphEdge


def get_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(api_key=settings.anthropic_api_key)


def read_file_content(repo_path: Path, file_path: str, max_lines: int = 150) -> str:
    """Read file content, truncated for API efficiency."""
    full_path = repo_path / file_path
    try:
        lines = full_path.read_text(encoding="utf-8", errors="ignore").splitlines()
        if len(lines) > max_lines:
            return "\n".join(lines[:max_lines]) + f"\n\n... ({len(lines) - max_lines} more lines)"
        return "\n".join(lines)
    except Exception:
        return ""


def summarize_files(
    files: list[FileInfo],
    repo_path: Path,
    repo_name: str,
) -> list[FileInfo]:
    """Generate AI summaries for each file."""
    client = get_client()

    # Build a compact file listing with contents for key files
    file_contents = []
    for f in files:
        if f.language in ("python", "javascript", "typescript", "java", "go", "rust"):
            content = read_file_content(repo_path, f.path)
            if content:
                file_contents.append(f"### {f.path} ({f.language}, layer: {f.layer})\n```\n{content}\n```")

    # Batch summarization - send all files at once for efficiency
    # Split into chunks if too many files
    chunk_size = 30
    for i in range(0, len(file_contents), chunk_size):
        chunk = file_contents[i:i + chunk_size]
        chunk_files = [f for f in files if f.language in ("python", "javascript", "typescript", "java", "go", "rust")][i:i + chunk_size]

        prompt = f"""Analyze these files from the "{repo_name}" repository.
For each file, provide a 1-2 sentence summary of what it does and its role in the codebase.

Respond with a JSON array where each element has:
- "path": the file path
- "summary": 1-2 sentence description

Files:
{chr(10).join(chunk)}
"""
        try:
            response = client.messages.create(
                model=settings.claude_model,
                max_tokens=4096,
                messages=[{"role": "user", "content": prompt}],
                system="You are a senior software engineer analyzing a codebase. Respond ONLY with valid JSON, no markdown fences.",
            )
            text = response.content[0].text.strip()
            # Clean potential markdown fences
            if text.startswith("```"):
                text = text.split("\n", 1)[1].rsplit("```", 1)[0]

            summaries = json.loads(text)
            summary_map = {s["path"]: s["summary"] for s in summaries}

            for f in chunk_files:
                if f.path in summary_map:
                    f.summary = summary_map[f.path]
        except Exception as e:
            print(f"Summarization error for chunk {i}: {e}")
            # Continue without summaries for this chunk

    return files


def generate_architecture_summary(
    files: list[FileInfo],
    edges: list[GraphEdge],
    repo_name: str,
    layers: dict[str, list[str]],
) -> str:
    """Generate a high-level architecture summary."""
    client = get_client()

    layer_summary = "\n".join(
        f"- {layer}: {len(paths)} files ({', '.join(paths[:5])}{'...' if len(paths) > 5 else ''})"
        for layer, paths in layers.items()
    )

    edge_summary = "\n".join(
        f"  {e.source} → {e.target}"
        for e in edges[:50]  # limit for token efficiency
    )

    prompt = f"""Analyze this codebase "{repo_name}" and write a clear, concise architecture overview (3-5 paragraphs).

**Layers detected:**
{layer_summary}

**Key dependencies (file → imports file):**
{edge_summary}

**File summaries:**
{chr(10).join(f'- {f.path}: {f.summary}' for f in files if f.summary)[:3000]}

Write an architecture overview covering:
1. What this project does (purpose)
2. Tech stack and frameworks used
3. How the code is organized (layers, modules)
4. Key data flows (request lifecycle, data pipeline, etc.)
5. Notable patterns or design decisions
"""

    try:
        response = client.messages.create(
            model=settings.claude_model,
            max_tokens=2048,
            messages=[{"role": "user", "content": prompt}],
            system="You are a senior architect writing an onboarding guide for new developers. Be clear, specific, and practical.",
        )
        return response.content[0].text.strip()
    except Exception as e:
        return f"Architecture summary generation failed: {e}"


def generate_tour(
    files: list[FileInfo],
    edges: list[GraphEdge],
    repo_name: str,
    architecture_summary: str,
) -> list[TourStep]:
    """Generate a guided tour of the codebase."""
    client = get_client()

    file_list = "\n".join(
        f"- {f.path} [{f.layer}]: {f.summary}"
        for f in files if f.summary
    )

    prompt = f"""Create a guided tour of the "{repo_name}" codebase for a new developer joining the team.

**Architecture:**
{architecture_summary[:1500]}

**Files:**
{file_list[:3000]}

Create an ordered tour of 5-10 stops. Each stop should visit a specific file and explain:
- Why we're looking at this file
- What it does and how it connects to other parts
- Key things to notice

Respond with a JSON array where each element has:
- "step": step number (1-based)
- "file_path": exact file path from the list above
- "title": short catchy title for this stop
- "narration": 2-4 sentences explaining this stop (conversational, like a tour guide)
- "highlights": array of 1-3 key things to notice

Start with the entry point, then follow the main data/request flow.
"""

    try:
        response = client.messages.create(
            model=settings.claude_model,
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
            system="You are an enthusiastic senior developer giving a new teammate a tour of the codebase. Be conversational and practical. Respond ONLY with valid JSON, no markdown fences.",
        )
        text = response.content[0].text.strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[1].rsplit("```", 1)[0]

        steps_data = json.loads(text)
        return [TourStep(**step) for step in steps_data]
    except Exception as e:
        print(f"Tour generation error: {e}")
        return []
