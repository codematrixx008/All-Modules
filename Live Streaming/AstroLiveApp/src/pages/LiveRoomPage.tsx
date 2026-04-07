import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { ensureLiveHubConnection, liveConnection } from '../hubs/liveHub';
import { LiveKitMediaSession } from '../services/livekitMedia';
import type { ChatMessage, LiveJoinResponse, LiveSession } from '../types/models';
import './LiveRoomPage.css';

type Gift = {
  id: number;
  name: string;
  icon: string;
  price: number;
};

const gifts: Gift[] = [
  { id: 1, name: 'Heart', icon: '💖', price: 11 },
  { id: 2, name: 'Rose', icon: '🌹', price: 21 },
  { id: 3, name: 'Chocolate', icon: '🍫', price: 101 },
  { id: 4, name: 'Sweet', icon: '🍬', price: 501 },
  { id: 5, name: 'Gift', icon: '🎁', price: 1100 },
  { id: 6, name: 'Gemstone', icon: '💎', price: 5100 }
];

type ViewerCountEvent = {
  liveSessionId: number;
  viewerCount: number;
};

type LiveEndedEvent = {
  liveSessionId: number;
};

type TypingEvent = {
  senderName: string;
};

export default function LiveRoomPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const role = searchParams.get('role') === 'host' ? 'host' : 'viewer';
  const displayName = searchParams.get('name') || (role === 'host' ? 'Astrologer Host' : 'Guest Viewer');
  const liveId = useMemo(() => Number(id), [id]);

  const [live, setLive] = useState<LiveSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const [error, setError] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [selectedGift, setSelectedGift] = useState<Gift | null>(null);
  const [balance] = useState(1000);
  const [joinPopup, setJoinPopup] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaSessionRef = useRef<LiveKitMediaSession | null>(null);
  const typingThrottleRef = useRef<number | null>(null);
  const chatOverlayRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!isJoined) {
      return;
    }

    const interval = window.setInterval(() => setLiveSeconds((seconds) => seconds + 1), 1000);
    return () => window.clearInterval(interval);
  }, [isJoined]);

  const formattedTime = useMemo(() => {
    const m = Math.floor(liveSeconds / 60).toString().padStart(2, '0');
    const s = (liveSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }, [liveSeconds]);

  useEffect(() => {
    if (!id || Number.isNaN(liveId)) {
      setError('Invalid live session id');
      return;
    }

    let ignore = false;

    Promise.all([api.getLiveById(id), api.getMessages(id)])
      .then(([session, chat]) => {
        if (ignore) {
          return;
        }

        setLive(session);
        setMessages(chat);
        setViewerCount(session.viewerCount);
        setError('');
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Failed to load');
        }
      });

    return () => {
      ignore = true;
    };
  }, [id, liveId]);

  useEffect(() => {
    if (!live || live.status !== 'Live') {
      return;
    }

    let active = true;

    const handleChat = (chat: ChatMessage) => {
      setMessages((prev) => [...prev, chat]);

      if (chat.message?.toLowerCase().includes('joined')) {
        setJoinPopup(`${chat.senderName} joined`);
        window.setTimeout(() => setJoinPopup(null), 2500);
      }
    };

    const handleTyping = ({ senderName }: TypingEvent) => {
      setTypingUsers((prev) => (prev.includes(senderName) ? prev : [...prev, senderName]));
      window.setTimeout(() => {
        setTypingUsers((prev) => prev.filter((name) => name !== senderName));
      }, 1500);
    };

    const handleViewerCount = ({ liveSessionId, viewerCount: count }: ViewerCountEvent) => {
      if (liveSessionId === liveId) {
        setViewerCount(count);
      }
    };

    const handleLiveEnded = ({ liveSessionId }: LiveEndedEvent) => {
      if (liveSessionId !== liveId) {
        return;
      }

      setLive((prev) => (prev ? { ...prev, status: 'Ended', endedReason: 'Live ended' } : prev));
      setError('This live has ended.');
      mediaSessionRef.current?.disconnect();
      setIsJoined(false);
      window.setTimeout(() => navigate('/'), 1200);
    };

    liveConnection.on('ChatReceived', handleChat);
    liveConnection.on('UserTyping', handleTyping);
    liveConnection.on('ViewerCountUpdated', handleViewerCount);
    liveConnection.on('LiveEnded', handleLiveEnded);

    void (async () => {
      try {
        await ensureLiveHubConnection();

        let joinResponse: LiveJoinResponse;
        if (role === 'host') {
          const cached = sessionStorage.getItem(`host-live-${liveId}`);
          if (!cached) {
            throw new Error('Host session details are missing. Start the live again from the dashboard.');
          }
          joinResponse = JSON.parse(cached) as LiveJoinResponse;
        } else {
          joinResponse = await api.joinLive(liveId, { displayName });
        }

        mediaSessionRef.current = new LiveKitMediaSession();

        if (role === 'host') {
          await mediaSessionRef.current.connectAsHost({
            url: joinResponse.liveKitUrl,
            token: joinResponse.token,
            localVideoEl: localVideoRef.current!
          });
        } else {
          await mediaSessionRef.current.connectAsViewer({
            url: joinResponse.liveKitUrl,
            token: joinResponse.token,
            remoteVideoEl: remoteVideoRef.current!
          });
        }

        await liveConnection.invoke('JoinLive', liveId, role, displayName);
        if (active) {
          setIsJoined(true);
          setLive((prev) => prev ? { ...prev, ...joinResponse } : joinResponse);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to join the live room');
        }
      }
    })();

    return () => {
      active = false;
      liveConnection.off('ChatReceived', handleChat);
      liveConnection.off('UserTyping', handleTyping);
      liveConnection.off('ViewerCountUpdated', handleViewerCount);
      liveConnection.off('LiveEnded', handleLiveEnded);
      void liveConnection.invoke('LeaveLive', liveId).catch(() => undefined);
      mediaSessionRef.current?.disconnect();
    };
  }, [displayName, live?.status, liveId, navigate, role]);

  useEffect(() => {
    const el = chatOverlayRef.current;
    if (!el) {
      return;
    }

    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (isNearBottom) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages.length]);

  function toggleMute() {
    const video = role === 'host' ? localVideoRef.current : remoteVideoRef.current;
    if (!video) {
      return;
    }

    video.muted = !video.muted;
    setIsMuted(video.muted);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      void containerRef.current?.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  }

  // async function stopLive() {
  //   await api.stopLive(liveId);
  //   await liveConnection.invoke('EndLive', liveId);
  //   navigate('/');
  // }

  async function stopLive() {
  try {
    if (role !== 'host') {
      alert('Only host can end live');
      return;
    }

    await liveConnection.invoke('EndLive', liveId);
    await api.stopLive(liveId);
    navigate('/');
  } catch (err) {
    console.error(err);
  }
}

  async function confirmEndLive() {
    if (!window.confirm('Are you sure you want to end live?')) {
      return;
    }

    await stopLive();
  }

  async function sendChat(e: FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) {
      return;
    }

    await liveConnection.invoke('SendChat', liveId, displayName, chatInput);
    setChatInput('');
  }

  function onTyping(value: string) {
    setChatInput(value);

    if (!value.trim() || typingThrottleRef.current) {
      return;
    }

    void liveConnection.invoke('SendTyping', liveId, displayName);
    typingThrottleRef.current = window.setTimeout(() => {
      typingThrottleRef.current = null;
    }, 1200);
  }

  if (!live) {
    return <div>Loading...</div>;
  }

  return (
    <div className={`live-container ${isFullscreen ? 'fullscreen-active' : ''}`} ref={containerRef}>
      <div className="live-main-layout">
        <div className="video-section">
          <div className="live-header">
            <div className="host-info">
              <img src={live.astrologer.avatarUrl} className="avatar" alt={live.astrologer.displayName} />
              <div className="host-meta">
                <div className="host-top">
                  <span className="host-name">{live.astrologer.displayName}</span>
                  <span className="live-badge">LIVE</span>
                </div>
                <div className="host-expertise">{live.astrologer.expertise}</div>
                <div className="viewer-count">👁 {viewerCount} • ⏱ {formattedTime}</div>
              </div>
            </div>

            <div className="header-actions">
              <button className="follow-btn">+ Follow</button>
              <button className="mute-btn" onClick={toggleMute}>{isMuted ? '🔇' : '🔊'}</button>
              {role === 'host' && (
                <button className="end-btn" onClick={confirmEndLive}>⛔</button>
              )}
            </div>
          </div>

          <div className="video-wrapper">
            <video
              ref={role === 'host' ? localVideoRef : remoteVideoRef}
              autoPlay
              playsInline
              muted={role === 'host'}
              className="video-main"
            />
            {joinPopup && <div className="join-popup">👤 {joinPopup}</div>}
            {showGiftModal && (
              <div className="gift-panel">
                <div className="gift-content">
                  <h3>Dakshina</h3>
                  <div className="gift-grid">
                    {gifts.map((gift) => (
                      <div
                        key={gift.id}
                        className={`gift-item ${selectedGift?.id === gift.id ? 'selected' : ''}`}
                        onClick={() => setSelectedGift(gift)}
                      >
                        <div>{gift.icon}</div>
                        <div>{gift.name}</div>
                        <div>₹{gift.price}</div>
                      </div>
                    ))}
                  </div>
                  <div className="gift-footer">
                    <button>Recharge</button>
                    <span>Curr. Balance: ₹{balance}</span>
                    <button
                      onClick={async () => {
                        if (selectedGift) {
                          await liveConnection.invoke('SendChat', liveId, displayName, selectedGift.icon);
                          setSelectedGift(null);
                          setShowGiftModal(false);
                        }
                      }}
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="chat-panel">
          <div className="chat-header">{live.title}</div>
          <div className="chat-subheader">{live.astrologer.bioShort}</div>
          {error && <div className="chat-alert">{error}</div>}
          <div className="chat-messages" ref={chatOverlayRef}>
            {messages.map((message, index) => {
              const initial = message.senderName?.charAt(0)?.toUpperCase();
              const isOwn = message.senderName === displayName;
              const isHost = message.senderName === live.astrologer.displayName;

              return (
                <div key={`${message.sentAtUtc}-${index}`} className={`chat-row ${isOwn ? 'own' : ''}`}>
                  {!isOwn && <div className="chat-avatar">{initial}</div>}
                  <div className="chat-content">
                    <div className="chat-name">
                      {message.senderName}
                      {isHost && <span className="badge host">HOST</span>}
                    </div>
                    <div className="chat-text">{message.message}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {typingUsers.length > 0 && (
            <div className="typing-floating">💬 {typingUsers.join(', ')} typing...</div>
          )}

          <div className="chat-input-bar">
            <input
              value={chatInput}
              onChange={(e) => onTyping(e.target.value)}
              placeholder="Write a comment"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void sendChat(e as unknown as FormEvent);
                }
              }}
            />
            <button onClick={(e) => void sendChat(e as unknown as FormEvent)}>➤</button>
            <button onClick={() => setShowGiftModal((v) => !v)}>🎁</button>
            <button onClick={toggleFullscreen}>⛶</button>
          </div>
        </div>
      </div>
    </div>
  );
}
