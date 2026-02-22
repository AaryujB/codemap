const API_BASE = '/api';

export async function startAnalysis(repoUrl, branch = 'main') {
  const res = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repo_url: repoUrl, branch }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to start analysis');
  }
  return res.json();
}

export async function pollStatus(taskId) {
  const res = await fetch(`${API_BASE}/status/${taskId}`);
  if (res.status === 404) {
    throw new Error('Analysis was interrupted (server restarted). Please try again.');
  }
  if (!res.ok) throw new Error('Failed to fetch status');
  return res.json();
}