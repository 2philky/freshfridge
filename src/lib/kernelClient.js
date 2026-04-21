function ensureOk(response) {
  if (response.ok) return response;
  throw new Error(`Kernel request failed with status ${response.status}`);
}

export async function getKernelStatus() {
  const response = await fetch('/api/kernel/status');
  ensureOk(response);
  return response.json();
}

export async function launchKernelCostcoReview(payload) {
  const response = await fetch('/api/kernel/costco-review', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  ensureOk(response);
  return response.json();
}

export async function closeKernelBrowserSession(sessionId) {
  const response = await fetch(`/api/kernel/browser-sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
  ensureOk(response);
  return response.json();
}
