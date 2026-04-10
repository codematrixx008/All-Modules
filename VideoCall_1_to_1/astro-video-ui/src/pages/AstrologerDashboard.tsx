import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import IncomingCallModal from "../components/IncomingCallModal";
import astrologers from "../data/astrologers.json";
import {
  acceptSession,
  getAstrologerRequests,
  rejectSession,
  requestCallback,
  type CallSessionDto
} from "../lib/callApi";
import { connection, startConnection } from "../signalr/signalrClient";
import "./AstrologerDashboard.css";

type IncomingCallState = {
  sessionId: number;
  roomId: string;
  consumerName: string;
  astrologerName: string;
};

type CallbackAcceptedPayload = {
  sessionId: number;
  roomId: string;
  astrologerId: number;
  astrologerName: string;
  consumerId: number;
  consumerName: string;
};

export default function AstrologerDashboard() {
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const astrologerId = Number(params.get("astrologerId") || "1");

  const astrologer = useMemo(
    () => astrologers.find((item) => item.id === astrologerId) ?? astrologers[0],
    [astrologerId]
  );

  const [isConnected, setIsConnected] = useState(false);
  const [incomingCall, setIncomingCall] = useState<IncomingCallState | null>(null);
  const [requests, setRequests] = useState<CallSessionDto[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [busySessionId, setBusySessionId] = useState<number | null>(null);

  const loadRequests = async () => {
    try {
      const data = await getAstrologerRequests(astrologer.id);
      setRequests(data);
    } catch (error) {
      console.error("Failed to load astrologer requests", error);
    } finally {
      setLoadingRequests(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      await startConnection();
      await connection.invoke("RegisterAstrologer", astrologer.id);

      if (isMounted) {
        setIsConnected(true);
      }
    };

    connection.on("IncomingCall", (payload: IncomingCallState) => {
      setIncomingCall(payload);
      void loadRequests();
    });

    connection.on("PendingRequestsUpdated", (targetAstrologerId: number) => {
      if (targetAstrologerId === astrologer.id) {
        void loadRequests();
      }
    });

    connection.on("CallbackAccepted", (payload: CallbackAcceptedPayload) => {
      if (payload.astrologerId !== astrologer.id) {
        return;
      }

      navigate(
        `/videocall?role=astrologer&room=${payload.roomId}&session=${payload.sessionId}&astroName=${encodeURIComponent(
          payload.astrologerName
        )}&consumerName=${encodeURIComponent(
          payload.consumerName
        )}&autoAccept=1&astrologerId=${payload.astrologerId}`
      );
    });

    connection.on("CallbackDeclined", () => {
      void loadRequests();
    });

    init().catch((error) => {
      console.error("Failed to register astrologer dashboard", error);
    });
    void loadRequests();

    return () => {
      isMounted = false;
      connection.off("IncomingCall");
      connection.off("PendingRequestsUpdated");
      connection.off("CallbackAccepted");
      connection.off("CallbackDeclined");
    };
  }, [astrologer.id, navigate]);

  const handleAccept = async () => {
    if (!incomingCall) {
      return;
    }

    try {
      const accepted = await acceptSession(incomingCall.sessionId);
      setIncomingCall(null);
      await loadRequests();

      navigate(
        `/videocall?role=astrologer&room=${accepted.roomId}&session=${accepted.id}&astroName=${encodeURIComponent(
          accepted.astrologerName
        )}&consumerName=${encodeURIComponent(
          accepted.consumerName
        )}&autoAccept=1&astrologerId=${accepted.astrologerId}`
      );
    } catch (error) {
      console.error("Accept call failed", error);
      alert(error instanceof Error ? error.message : "Unable to accept call");
    }
  };

  const handleReject = async () => {
    if (!incomingCall) {
      return;
    }

    try {
      await rejectSession(incomingCall.sessionId);
      setIncomingCall(null);
      await loadRequests();
    } catch (error) {
      console.error("Reject call failed", error);
      alert(error instanceof Error ? error.message : "Unable to reject call");
    }
  };

  const handleCallback = async (request: CallSessionDto) => {
    try {
      setBusySessionId(request.id);
      await requestCallback(request.id);
      await loadRequests();
    } catch (error) {
      console.error("Callback request failed", error);
      alert(error instanceof Error ? error.message : "Unable to request callback");
    } finally {
      setBusySessionId(null);
    }
  };

  return (
    <div className="dashboard-container">
      <IncomingCallModal
        visible={Boolean(incomingCall)}
        onAccept={handleAccept}
        onReject={handleReject}
        title={`Incoming Call for ${astrologer.name}`}
        subtitle={
          incomingCall
            ? `${incomingCall.consumerName} is calling you.`
            : "Waiting for the next customer..."
        }
      />

      <div className="dashboard-shell">
        <div className="dashboard-hero">
          <div>
            <div className="dashboard-eyebrow">Astrologer Console</div>
            <h1>{astrologer.name}</h1>
            <p>
              {isConnected
                ? "You are online. Incoming requests and callback queue are active."
                : "Connecting your dashboard..."}
            </p>
          </div>
          <div className={`status-pill ${isConnected ? "online" : "offline"}`}>
            {isConnected ? "Online" : "Connecting"}
          </div>
        </div>

        <div className="dashboard-grid">
          <section className="queue-panel">
            <div className="panel-head">
              <div>
                <h2>Requested Calls</h2>
                <p>See who tried to reach you and call them back when free.</p>
              </div>
              <button className="refresh-btn" onClick={() => void loadRequests()}>
                Refresh
              </button>
            </div>

            <div className="request-list">
              {loadingRequests ? (
                <div className="empty-state">Loading requests...</div>
              ) : requests.length === 0 ? (
                <div className="empty-state">No pending consumer requests right now.</div>
              ) : (
                requests.map((request) => (
                  <div key={request.id} className="request-card">
                    <div className="request-main">
                      <div className="request-avatar">
                        {request.consumerName.charAt(0)}
                      </div>
                      <div>
                        <div className="request-name">{request.consumerName}</div>
                        <div className="request-meta">
                          Session #{request.id} · {request.status}
                        </div>
                      </div>
                    </div>

                    <div className="request-actions">
                      <div className="request-time">
                        {new Date(request.createdAt).toLocaleString()}
                      </div>
                      <button
                        className="callback-btn"
                        onClick={() => void handleCallback(request)}
                        disabled={busySessionId === request.id}
                      >
                        {busySessionId === request.id
                          ? "Sending..."
                          : request.status === "CallbackRequested"
                            ? "Calling Back..."
                            : "Call Back"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="info-panel">
            <h2>How It Works</h2>
            <ul>
              <li>If you are busy, the consumer request stays in your queue.</li>
              <li>Use `Call Back` when you are free.</li>
              <li>The consumer gets a popup with `Accept` and `Cancel`.</li>
              <li>When the consumer accepts, your dashboard moves you into the call automatically.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
