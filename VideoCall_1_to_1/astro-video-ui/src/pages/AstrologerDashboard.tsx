import { useEffect, useState } from "react";
import { connection, startConnection } from "../signalr/signalrClient";
import { useNavigate } from "react-router-dom";
import IncomingCallModal from "../components/IncomingCallModal";
import "./AstrologerDashboard.css";

export default function AstrologerDashboard() {

  const navigate = useNavigate();

  const astrologerName = "Astro Raj";

  const [incoming, setIncoming] = useState(false);
  const [callerId, setCallerId] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [consumerName, setConsumerName] = useState("Rohit Mehra");

  useEffect(() => {

    const init = async () => {

      await startConnection();

      connection.on("IncomingCall", (cid: string, room: string) => {
        console.log("Incoming call");

        setCallerId(cid);
        setRoomId(room);   //  get real room
        setIncoming(true);
      });
    };

    init();

    return () => {
      connection.off("IncomingCall");
    };

  }, []);


  const acceptCall = async () => {

    if (!callerId || !roomId) return;

    setIncoming(false);

    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session");

    // SignalR accept (for WebRTC)
    await connection.invoke("AcceptCall", callerId);

    // Update database
    if (sessionId) {
      await fetch(`https://localhost:7028/api/call/accept/${sessionId}`, {
        method: "POST"
      });
    }

    navigate(
      `/videocall?role=astrologer&room=${roomId}&session=${sessionId}&astroName=${encodeURIComponent(astrologerName)}&consumerName=${encodeURIComponent(consumerName)}`
    );
  };

  return (
    <div className="dashboard-container">

      <IncomingCallModal
        visible={incoming}
        onAccept={acceptCall}
        onReject={() => setIncoming(false)}
      />

      <h2>🔮 Astrologer Dashboard</h2>
      <p>Status: 🟢 Online</p>

    </div>
  );
}