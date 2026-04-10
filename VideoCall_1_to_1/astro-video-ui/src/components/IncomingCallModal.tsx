import React from "react";
import "./IncomingCallModal.css";

type Props = {
  visible: boolean;
  onAccept: () => void;
  onReject: () => void;
  title?: string;
  subtitle?: string;
};

export default function IncomingCallModal({
  visible,
  onAccept,
  onReject,
  title = "Incoming Call",
  subtitle = "Someone is calling you..."
}: Props) {
  if (!visible) return null;

  return (
    <div style={overlay}>
      <div style={card}>
        <div style={pulseCircle}>
          <span style={{ fontSize: 32 }}>📞</span>
        </div>

        <h2 style={titleStyle}>{title}</h2>
        <p style={subtitleStyle}>{subtitle}</p>

        <div style={buttonRow}>
          <button style={acceptBtn} onClick={onAccept}>
            Accept
          </button>

          <button style={rejectBtn} onClick={onReject}>
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================= STYLES ================= */

const overlay: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "linear-gradient(135deg, #FF6A00, #C2410C)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 1000
};

const card: React.CSSProperties = {
  background: "rgba(255,255,255,0.12)",
  backdropFilter: "blur(15px)",
  padding: "40px 35px",
  borderRadius: 20,
  textAlign: "center",
  color: "white",
  width: 320,
  boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
};

const titleStyle: React.CSSProperties = {
  marginTop: 20,
  marginBottom: 8,
  fontWeight: 600
};

const subtitleStyle: React.CSSProperties = {
  opacity: 0.85,
  fontSize: 14
};

const buttonRow: React.CSSProperties = {
  marginTop: 30,
  display: "flex",
  justifyContent: "space-between"
};

const acceptBtn: React.CSSProperties = {
  flex: 1,
  background: "white",
  color: "#C2410C",
  border: "none",
  padding: "12px 0",
  borderRadius: 50,
  fontWeight: 600,
  cursor: "pointer",
  marginRight: 10,
  transition: "0.3s ease"
};

const rejectBtn: React.CSSProperties = {
  flex: 1,
  background: "rgba(255,255,255,0.2)",
  color: "white",
  border: "1px solid rgba(255,255,255,0.5)",
  padding: "12px 0",
  borderRadius: 50,
  fontWeight: 600,
  cursor: "pointer",
  transition: "0.3s ease"
};

const pulseCircle: React.CSSProperties = {
  width: 80,
  height: 80,
  margin: "0 auto",
  borderRadius: "50%",
  background: "rgba(255,255,255,0.2)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  animation: "pulse 1.5s infinite"
};
