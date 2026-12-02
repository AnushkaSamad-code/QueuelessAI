const API_BASE_URL = 'http://localhost:8000';

async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: controller.signal,
      ...options,
    });
    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errBody = await response.json();
        if (errBody?.detail) detail = errBody.detail;
      } catch {
        // ignore JSON parse errors
      }
      throw new Error(detail);
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkBackendHealth() {
  return requestJson('/api/health');
}

export async function fetchLabState() {
  return requestJson('/api/state');
}

export async function createBookingApi(payload) {
  return requestJson('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function registerWalkInApi(payload) {
  return requestJson('/api/walkin', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyArrivalApi(token) {
  return requestJson(`/api/tickets/${encodeURIComponent(token)}/verify`, {
    method: 'POST',
  });
}

export async function expireTicketApi(token) {
  return requestJson(`/api/tickets/${encodeURIComponent(token)}/expire`, {
    method: 'POST',
  });
}

export async function checkInLateApi(token) {
  return requestJson(`/api/tickets/${encodeURIComponent(token)}/checkin-late`, {
    method: 'POST',
  });
}

export async function escalateUrgencyApi(token) {
  return requestJson(`/api/tickets/${encodeURIComponent(token)}/escalate`, {
    method: 'POST',
  });
}

export async function callNextApi(wingId) {
  return requestJson(`/api/wings/${encodeURIComponent(wingId)}/call-next`, {
    method: 'POST',
  });
}

export async function startServiceApi(token) {
  return requestJson(`/api/tickets/${encodeURIComponent(token)}/start`, {
    method: 'POST',
  });
}

export async function completeServiceApi(token) {
  return requestJson(`/api/tickets/${encodeURIComponent(token)}/complete`, {
    method: 'POST',
  });
}

export async function toggleWingStatusApi(wingId) {
  return requestJson(`/api/wings/${encodeURIComponent(wingId)}/toggle`, {
    method: 'POST',
  });
}

export async function updateServiceDurationApi(serviceId, avgMinutes) {
  return requestJson(`/api/services/${encodeURIComponent(serviceId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ avgMinutes }),
  });
}
