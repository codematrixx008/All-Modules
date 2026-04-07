import type { AstrologerProfile, ChatMessage, LiveJoinResponse, LiveSession } from '../types/models';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://localhost:5099';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  getAstrologers: () => request<AstrologerProfile[]>('/api/live/astrologers'),
  getActiveLives: () => request<LiveSession[]>('/api/live/active'),
  getLiveById: (id: string | number) => request<LiveSession>(`/api/live/${id}`),
  getMessages: (id: string | number) => request<ChatMessage[]>(`/api/live/${id}/messages`),
  startLive: (payload: { astrologerId: number; title: string; description: string }) =>
    request<LiveJoinResponse>('/api/live/start', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  joinLive: (id: string | number, payload: { displayName: string }) =>
    request<LiveJoinResponse>(`/api/live/${id}/join`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  stopLive: (id: number) =>
    request<LiveSession>(`/api/live/${id}/stop`, {
      method: 'POST'
    })
};

export { API_BASE };
