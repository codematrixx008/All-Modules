import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { ensureLiveHubConnection, liveConnection } from "../hubs/liveHub";
import { LiveKitMediaSession } from "../services/livekitMedia";
import type { ChatMessage, LiveJoinResponse, LiveSession } from "../types/models";
import "./LiveRoomPage.css";

export default function LiveRoomPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const role = searchParams.get("role") === "host" ? "host" : "viewer";
  const displayName =
    searchParams.get("name") ||
    (role === "host" ? "Astrologer Host" : "Guest Viewer");

  const liveId = useMemo(() => Number(id), [id]);

  const [live, setLive] = useState<LiveSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [error, setError] = useState("");
  const [isJoined, setIsJoined] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaSessionRef = useRef<LiveKitMediaSession | null>(null);
  const typingThrottleRef = useRef<number | null>(null);
  // ADD THESE STATES
  const [isMuted, setIsMuted] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);

  // TIMER
  useEffect(() => {
    if (!isJoined) return;

    const interval = setInterval(() => {
      setLiveSeconds((s) => s + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isJoined]);

  const formattedTime = useMemo(() => {
    const m = Math.floor(liveSeconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (liveSeconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }, [liveSeconds]);

  // MUTE
  function toggleMute() {
    const video = role === "host" ? localVideoRef.current : remoteVideoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setIsMuted(video.muted);
  }

  // END CONFIRM
  async function confirmEndLive() {
    if (!window.confirm("Are you sure you want to end live?")) return;
    await stopLive();
  }

  /* ================= LOAD DATA ================= */

  useEffect(() => {
    if (!id || Number.isNaN(liveId)) {
      setError("Invalid live session id");
      return;
    }

    let ignore = false;

    Promise.all([api.getLiveById(id), api.getMessages(id)])
      .then(([session, chat]) => {
        if (!ignore) {
          setLive(session);
          setMessages(chat);
          setViewerCount(session.viewerCount);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      });

    return () => {
      ignore = true;
    };
  }, [id, liveId]);

  /* ================= LIVEKIT + SIGNALR ================= */

  useEffect(() => {
    if (!live || live.status !== "Live") return;

    let active = true;

    const handleChat = (chat: ChatMessage) =>
      setMessages((prev) => [...prev, chat]);

    const handleViewerCount = ({ viewerCount }: any) =>
      setViewerCount(viewerCount);

    const handleTyping = ({ senderName }: any) => {
      setTypingUsers((prev) =>
        prev.includes(senderName) ? prev : [...prev, senderName]
      );

      setTimeout(() => {
        setTypingUsers((prev) =>
          prev.filter((x) => x !== senderName)
        );
      }, 1500);
    };

    const handleLiveEnded = () => {
      setError("Live ended");
      mediaSessionRef.current?.disconnect();
      navigate("/");
    };

    liveConnection.on("ChatReceived", handleChat);
    liveConnection.on("ViewerCountUpdated", handleViewerCount);
    liveConnection.on("UserTyping", handleTyping);
    liveConnection.on("LiveEnded", handleLiveEnded);

    (async () => {
      try {
        await ensureLiveHubConnection();

        let joinResponse: LiveJoinResponse;

        if (role === "host") {
          const cached = sessionStorage.getItem(`host-live-${liveId}`);
          if (!cached) throw new Error("Host token missing");
          joinResponse = JSON.parse(cached);
        } else {
          joinResponse = await api.joinLive(liveId, { displayName });
        }

        mediaSessionRef.current = new LiveKitMediaSession();

        if (role === "host") {
          await mediaSessionRef.current.connectAsHost({
            url: joinResponse.liveKitUrl,
            token: joinResponse.token,
            localVideoEl: localVideoRef.current!,
          });
        } else {
          await mediaSessionRef.current.connectAsViewer({
            url: joinResponse.liveKitUrl,
            token: joinResponse.token,
            remoteVideoEl: remoteVideoRef.current!,
          });
        }

        await liveConnection.invoke("JoinLive", liveId, role, displayName);

        if (active) setIsJoined(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Join failed");
      }
    })();

    return () => {
      active = false;

      liveConnection.off("ChatReceived", handleChat);
      liveConnection.off("ViewerCountUpdated", handleViewerCount);
      liveConnection.off("UserTyping", handleTyping);
      liveConnection.off("LiveEnded", handleLiveEnded);

      mediaSessionRef.current?.disconnect();
      mediaSessionRef.current = null;

      if (liveConnection.state === "Connected") {
        liveConnection.invoke("LeaveLive", liveId);
      }
    };
  }, [live, role, liveId]);

  /* ================= CHAT ================= */

  async function sendChat(e: FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;

    await liveConnection.invoke(
      "SendChat",
      liveId,
      displayName,
      chatInput
    );

    setChatInput("");
  }

  function onTyping(value: string) {
    setChatInput(value);

    if (!value.trim() || typingThrottleRef.current) return;

    liveConnection.invoke("SendTyping", liveId, displayName);

    typingThrottleRef.current = window.setTimeout(() => {
      typingThrottleRef.current = null;
    }, 1200);
  }

  /* ================= STOP ================= */

  async function stopLive() {
    await liveConnection.invoke("EndLive", liveId);
    await api.stopLive(liveId);
    navigate("/");
  }

  if (!live) return <div>Loading...</div>;

  /* ================= UI ================= */

  return (
    <div className="live-container">

      {/* HEADER */}
      <div className="live-header">
        <div className="host-info">
          <img src="https://i.pravatar.cc/100" className="avatar" />
          <div>
            <div className="host-name">{live.astrologerName}</div>
            <div className="viewer-count">
              👁 {viewerCount} • ⏱ {formattedTime}
            </div>
          </div>
        </div>

        <div className="header-actions">
          <button className="mute-btn" onClick={toggleMute}>
            {isMuted ? "🔇" : "🔊"}
          </button>

          {role === "host" && (
            <button className="end-btn" onClick={confirmEndLive}>
              ⛔ End
            </button>
          )}
        </div>
      </div>

      {/* VIDEO */}
      <div className="video-wrapper">
        <video
          ref={role === "host" ? localVideoRef : remoteVideoRef}
          autoPlay
          playsInline
          muted
          className="video-main"
        />

        {/* ❤️ REACTIONS */}
        <div className="reactions">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="heart">❤️</span>
          ))}
        </div>

        {/* 💬 CHAT */}
        <div className="chat-overlay">
          {messages.slice(-5).map((m, i) => (
            <div key={i} className="chat-bubble">
              <strong>{m.senderName}</strong> {m.message}
            </div>
          ))}

          {/* ✍️ TYPING */}
          {typingUsers.length > 0 && (
            <div className="typing-indicator">
              {typingUsers.join(", ")} typing...
            </div>
          )}
        </div>

        {/* 🎁 GIFT BUTTON */}
        <div className="gift-box" onClick={() => setShowGiftModal(true)}>
          🎁
        </div>

        {/* INPUT */}
        <form className="chat-input" onSubmit={sendChat}>
          <input
            value={chatInput}
            onChange={(e) => onTyping(e.target.value)}
            placeholder="Ask about your future..."
          />
          <button type="submit">➤</button>
        </form>
      </div>

      {/* 🎁 GIFT MODAL */}
      {showGiftModal && (
        <div className="gift-modal">
          <div className="gift-content">
            <h3>Send Blessings ✨</h3>

            <div className="gift-grid">
              {["🌹", "💎", "🪔", "🔮"].map((g, i) => (
                <button key={i} className="gift-item">
                  {g}
                </button>
              ))}
            </div>

            <button onClick={() => setShowGiftModal(false)}>Close</button>
          </div>
        </div>
      )}

      {error && <div className="error-box">{error}</div>}
    </div>
  );
}