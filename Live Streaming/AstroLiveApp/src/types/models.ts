export type AstrologerProfile = {
  id: number;
  displayName: string;
  expertise: string;
  avatarUrl: string;
  bioShort: string;
  isActive?: boolean;
};

export type LiveSession = {
  id: number;
  publicId: string;
  astrologerId: number;
  astrologerName: string;
  title: string;
  description: string;
  status: string;
  startedAtUtc?: string;
  endedAtUtc?: string;
  endedReason?: string;
  createdAtUtc?: string;
  viewerCount: number;
  mediaRoomName?: string;
  chatEnabled?: boolean;
  astrologer: AstrologerProfile;
};

export type LiveJoinResponse = LiveSession & {
  liveSessionId: number;
  liveKitUrl: string;
  token: string;
};

export type ChatMessage = {
  id: number;
  liveSessionId: number;
  senderName: string;
  senderRole: string;
  message: string;
  sentAtUtc: string;
};
