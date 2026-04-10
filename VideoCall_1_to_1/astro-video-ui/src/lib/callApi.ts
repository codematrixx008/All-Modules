export const API_BASE_URL = "https://localhost:7028";

export type CallSessionDto = {
  id: number;
  roomId: string;
  astrologerId: number;
  consumerId: number;
  astrologerName: string;
  consumerName: string;
  status: string;
  ratePerMinute: number;
  createdAt: string;
  acceptedAt?: string | null;
  endedAt?: string | null;
  astrologerOnline: boolean;
  astrologerBusy: boolean;
};

export type AstrologerAvailabilityDto = {
  astrologerId: number;
  isOnline: boolean;
  isBusy: boolean;
};

export async function createSession(payload: {
  astrologerId: number;
  consumerId: number;
  astrologerName: string;
  consumerName: string;
}) {
  const response = await fetch(`${API_BASE_URL}/api/call/create-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function getSession(sessionId: string | number) {
  const response = await fetch(`${API_BASE_URL}/api/call/session/${sessionId}`);

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function acceptSession(sessionId: string | number) {
  const response = await fetch(`${API_BASE_URL}/api/call/accept/${sessionId}`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function rejectSession(sessionId: string | number) {
  const response = await fetch(`${API_BASE_URL}/api/call/reject/${sessionId}`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function getAstrologerRequests(astrologerId: string | number) {
  const response = await fetch(
    `${API_BASE_URL}/api/call/astrologer/${astrologerId}/requests`
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto[]>;
}

export async function requestCallback(sessionId: string | number) {
  const response = await fetch(`${API_BASE_URL}/api/call/callback/${sessionId}`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function acceptCallback(sessionId: string | number) {
  const response = await fetch(
    `${API_BASE_URL}/api/call/callback-accept/${sessionId}`,
    {
      method: "POST"
    }
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function declineCallback(sessionId: string | number) {
  const response = await fetch(
    `${API_BASE_URL}/api/call/callback-decline/${sessionId}`,
    {
      method: "POST"
    }
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function getAstrologerAvailability(ids: number[]) {
  const params = new URLSearchParams();
  ids.forEach((id) => params.append("ids", String(id)));

  const response = await fetch(
    `${API_BASE_URL}/api/call/astrologers/availability?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<AstrologerAvailabilityDto[]>;
}

export async function endSession(sessionId: string | number) {
  const response = await fetch(`${API_BASE_URL}/api/call/end/${sessionId}`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<CallSessionDto>;
}

export async function deductBalance(sessionId: string | number) {
  const response = await fetch(`${API_BASE_URL}/api/call/deduct/${sessionId}`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<number>;
}
