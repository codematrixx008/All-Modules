// ✅ EXACT ORIGINAL + UI MATCH IMAGE + FULLSCREEN + INLINE GIFT PANEL

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { ensureLiveHubConnection, liveConnection } from "../hubs/liveHub";
import { LiveKitMediaSession } from "../services/livekitMedia";
import type {
  ChatMessage,
  LiveJoinResponse,
  LiveSession,
} from "../types/models";
import "./LiveRoomPage.css";

/* ---------------- GIFT TYPES ---------------- */

type Gift = {
  id: number;
  name: string;
  icon: string;
  price: number;
};

const gifts: Gift[] = [
  { id: 1, name: "Heart", icon: "💖", price: 11 },
  { id: 2, name: "Rose", icon: "🌹", price: 21 },
  { id: 3, name: "Chocolate", icon: "🍫", price: 101 },
  { id: 4, name: "Sweet", icon: "🍬", price: 501 },
  { id: 5, name: "Gift", icon: "🎁", price: 1100 },
  { id: 6, name: "Gemstone", icon: "💎", price: 5100 },
];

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

  // 🔥 NEW REF FOR FULLSCREEN
  const containerRef = useRef<HTMLDivElement | null>(null);

  // ADD THESE STATES
  const [isMuted, setIsMuted] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);

  const [selectedGift, setSelectedGift] = useState<Gift | null>(null);
  const [balance, setBalance] = useState(1000);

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

  // FULLSCREEN
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }

  // MUTE
  function toggleMute() {
    const video =
      role === "host" ? localVideoRef.current : remoteVideoRef.current;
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

    liveConnection.on("ChatReceived", (chat) =>
      setMessages((prev) => [...prev, chat]),
    );

    const handleTyping = ({ senderName }: any) => {
      setTypingUsers((prev) =>
        prev.includes(senderName) ? prev : [...prev, senderName],
      );

      setTimeout(() => {
        setTypingUsers((prev) => prev.filter((x) => x !== senderName));
      }, 1500);
    };

    liveConnection.on("UserTyping", handleTyping);

    (async () => {
      try {
        await ensureLiveHubConnection();

        const joinResponse =
          role === "host"
            ? JSON.parse(sessionStorage.getItem(`host-live-${liveId}`)!)
            : await api.joinLive(liveId, { displayName });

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
      } catch {}
    })();

    return () => {
      liveConnection.off("UserTyping", handleTyping);
      mediaSessionRef.current?.disconnect();
    };
  }, [live, role, liveId]);

  /* ================= CHAT ================= */

  async function sendChat(e: FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;

    await liveConnection.invoke("SendChat", liveId, displayName, chatInput);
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
    <div className="live-container" ref={containerRef}>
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
              ⛔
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

        {/* CHAT */}
        <div className="chat-overlay">
          {messages.slice(-5).map((m, i) => (
            <div key={i} className="chat-bubble">
              <strong>{m.senderName}</strong> {m.message}
            </div>
          ))}

          {/* TYPING */}
          {typingUsers.length > 0 && (
            <div className="typing-indicator">
              {typingUsers.join(", ")} typing...
            </div>
          )}
        </div>

        {/* INPUT + BUTTONS */}
        <div className="bottom-bar">
          <input
            value={chatInput}
            onChange={(e) => onTyping(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                sendChat(e as any);
              }
            }}
            placeholder="Write a comment"
          />

          <button onClick={(e) => sendChat(e as any)}>➤</button>

          <button onClick={() => setShowGiftModal(!showGiftModal)}>🎁</button>

          <button onClick={toggleFullscreen}>⛶</button>
        </div>

        {/* INLINE GIFT PANEL */}
        {showGiftModal && (
          <div className="gift-panel">
            <h3>Dakshina</h3>

            <div className="gift-grid">
              {gifts.map((g) => (
                <div
                  key={g.id}
                  className={`gift-item ${selectedGift?.id === g.id ? "selected" : ""}`}
                  onClick={() => setSelectedGift(g)}
                >
                  <div>{g.icon}</div>
                  <div>{g.name}</div>
                  <div>₹{g.price}</div>
                </div>
              ))}
            </div>

            <div className="gift-footer">
              <button>Recharge</button>
              <span>Curr. Balance: ₹{balance}</span>
              <button
                onClick={async () => {
                  if (selectedGift) {
                    await liveConnection.invoke(
                      "SendChat",
                      liveId,
                      displayName,
                      selectedGift.icon,
                    );
                    setSelectedGift(null);
                    setShowGiftModal(false);
                  }
                }}
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ height: "300px", padding: "200px" }}>data</div>
    </div>
  );
}
