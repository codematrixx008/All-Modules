import { useEffect, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  acceptCallback,
  declineCallback,
  type CallSessionDto
} from "../lib/callApi";
import { getConsumerProfile } from "../lib/consumerProfile";
import { connection, startConnection } from "../signalr/signalrClient";

type CallbackPayload = {
  sessionId: number;
  roomId: string;
  astrologerId: number;
  astrologerName: string;
  consumerId: number;
  consumerName: string;
};

export default function ConsumerNotificationHost() {
  const navigate = useNavigate();
  const location = useLocation();
  const [callbackOffer, setCallbackOffer] = useState<CallbackPayload | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isAstrologerView =
      location.pathname === "/astrologer" || params.get("role") === "astrologer";
    const profile = getConsumerProfile();

    if (isAstrologerView || !profile) {
      return;
    }

    let mounted = true;

    const init = async () => {
      await startConnection();
      await connection.invoke("RegisterConsumer", profile.id);
    };

    connection.on("CallbackOffer", (payload: CallbackPayload) => {
      if (mounted && payload.consumerId === profile.id) {
        setCallbackOffer(payload);
      }
    });

    init().catch((error) => {
      console.error("Consumer notification registration failed", error);
    });

    return () => {
      mounted = false;
      connection.off("CallbackOffer");
    };
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!callbackOffer) {
      return;
    }

    if (location.pathname === "/videocall") {
      return;
    }
  }, [callbackOffer, location.pathname]);

  const openAcceptedCall = (session: CallSessionDto) => {
    navigate(
      `/videocall?role=consumer&room=${session.roomId}&session=${session.id}&astroName=${encodeURIComponent(
        session.astrologerName
      )}&consumerName=${encodeURIComponent(session.consumerName)}`
    );
  };

  const handleAccept = async () => {
    if (!callbackOffer) {
      return;
    }

    try {
      const session = await acceptCallback(callbackOffer.sessionId);
      setCallbackOffer(null);
      openAcceptedCall(session);
    } catch (error) {
      console.error("Accept callback failed", error);
      alert(error instanceof Error ? error.message : "Unable to accept callback");
    }
  };

  const handleDecline = async () => {
    if (!callbackOffer) {
      return;
    }

    try {
      await declineCallback(callbackOffer.sessionId);
      setCallbackOffer(null);
    } catch (error) {
      console.error("Decline callback failed", error);
      alert(error instanceof Error ? error.message : "Unable to decline callback");
    }
  };

  if (!callbackOffer) {
    return null;
  }

  return (
    <div style={overlay}>
      <div style={card}>
        <div style={badge}>Astrologer Calling</div>
        <h3 style={title}>{callbackOffer.astrologerName} is calling you</h3>
        <p style={subtitle}>Please pick the call now or cancel this callback request.</p>
        <div style={buttonRow}>
          <button style={acceptBtn} onClick={handleAccept}>
            Accept
          </button>
          <button style={declineBtn} onClick={handleDecline}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

const overlay: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(10, 10, 15, 0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 2000
};

const card: CSSProperties = {
  width: 360,
  maxWidth: "calc(100vw - 32px)",
  borderRadius: 24,
  padding: 24,
  color: "white",
  background:
    "linear-gradient(145deg, rgba(111, 33, 13, 0.96), rgba(235, 94, 24, 0.96))",
  boxShadow: "0 24px 60px rgba(0,0,0,0.28)"
};

const badge: CSSProperties = {
  display: "inline-block",
  padding: "6px 12px",
  borderRadius: 999,
  background: "rgba(255,255,255,0.16)",
  fontSize: 12,
  fontWeight: 700,
  marginBottom: 14
};

const title: CSSProperties = {
  margin: 0,
  fontSize: 24,
  lineHeight: 1.2
};

const subtitle: CSSProperties = {
  marginTop: 10,
  marginBottom: 22,
  opacity: 0.92
};

const buttonRow: CSSProperties = {
  display: "flex",
  gap: 12
};

const acceptBtn: CSSProperties = {
  flex: 1,
  border: "none",
  borderRadius: 999,
  padding: "12px 16px",
  background: "white",
  color: "#7c2d12",
  fontWeight: 700,
  cursor: "pointer"
};

const declineBtn: CSSProperties = {
  flex: 1,
  border: "1px solid rgba(255,255,255,0.24)",
  borderRadius: 999,
  padding: "12px 16px",
  background: "rgba(255,255,255,0.08)",
  color: "white",
  fontWeight: 700,
  cursor: "pointer"
};
