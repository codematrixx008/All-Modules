import { useEffect, useRef, useState } from "react";
import { connection, startConnection } from "../signalr/signalrClient";
import { createPeer, getPeer, closePeer } from "../webrtc/webrtcService";
import IncomingCallModal from "../components/IncomingCallModal";
import {
  FiMic,
  FiMicOff,
  FiVideo,
  FiVideoOff,
  FiPhoneOff,
  FiMonitor
} from "react-icons/fi";
import "./VideoCallPage.css";
import { useNavigate } from "react-router-dom";

export default function VideoCallPage() {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("session");
  const role = params.get("role") || "consumer";
  const roomId = params.get("room") || "";
  const astrologerName = params.get("astroName") || "Astrologer";
  const consumerName = params.get("consumerName") || "Consumer";

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [incoming, setIncoming] = useState(false);
  const [callerId, setCallerId] = useState<string | null>(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [timer, setTimer] = useState(0);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [pipPosition, setPipPosition] = useState({ x: 40, y: 120 });
  const [dragging, setDragging] = useState(false);
  const [isSwapped, setIsSwapped] = useState(false);

  const remoteRef = useRef<HTMLVideoElement>(null);
  const pipRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<any>(null);
  const offset = useRef({ x: 0, y: 0 });
  const qualityIntervalRef = useRef<number | null>(null);

  const navigate = useNavigate();
  const callTimeoutRef = useRef<number | null>(null);
  const [wallet, setWallet] = useState(50); // example
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [signalLevel, setSignalLevel] = useState(0); // 0 to 4

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);

  const recordingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  /* ================= CAMERA ================= */

  const startCamera = async (): Promise<MediaStream> => {
    if (!window.isSecureContext) {
      throw new Error("Page is not running in secure context (HTTPS required)");
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera API not available in this browser");
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      setLocalStream(stream);
      return stream;
    } catch (err) {
      console.error("getUserMedia failed:", err);
      throw err;
    }
  };

  /* ================= TIMER ================= */

  const startTimer = () => {
    timerRef.current = window.setInterval(async () => {
      setTimer(prev => {
        const newTime = prev + 1;

        // 💰 Deduct every 60 sec
        // 💰 Deduct every 60 sec
        if (role === "consumer" && newTime % 60 === 0 && sessionId) {

          fetch(`https://localhost:7028/api/call/deduct/${sessionId}`, {
            method: "POST"
          });

          setWallet(w => {
            const updated = w - 20;
            if (updated <= 0) {
              endCall();
              return 0;
            }
            return updated;
          });
        }

        return newTime;
      });
    }, 1000);
  };

  const stopTimer = () => {
    clearInterval(timerRef.current);
    setTimer(0);
  };

  const startScreenRecording = () => {
    if (!remoteStream || !localStream) return;

    const remoteVideo = remoteRef.current;
    const localVideo = pipRef.current;

    if (!remoteVideo || !localVideo) return;

    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;

    recordingCanvasRef.current = canvas;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      // Draw remote full screen
      ctx.drawImage(remoteVideo, 0, 0, canvas.width, canvas.height);

      // Draw local PIP bottom right
      const pipWidth = 300;
      const pipHeight = 170;

      ctx.drawImage(
        localVideo,
        canvas.width - pipWidth - 20,
        canvas.height - pipHeight - 20,
        pipWidth,
        pipHeight
      );

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    const canvasStream = canvas.captureStream(30);

    // Merge audio
    const audioContext = new AudioContext();
    const destination = audioContext.createMediaStreamDestination();

    const remoteAudio = audioContext.createMediaStreamSource(remoteStream);
    remoteAudio.connect(destination);

    const localAudio = audioContext.createMediaStreamSource(localStream);
    localAudio.connect(destination);

    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...destination.stream.getAudioTracks()
    ]);

    const recorder = new MediaRecorder(combinedStream, {
      mimeType: "video/webm"
    });

    mediaRecorderRef.current = recorder;
    recordedChunksRef.current = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        recordedChunksRef.current.push(e.data);
      }
    };

    recorder.onstop = () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      downloadRecording();
    };

    recorder.start();
    setIsRecording(true);
  };

  const stopScreenRecording = () => {
    if (!mediaRecorderRef.current) return;

    if (mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }

    setIsRecording(false);
  };


  const downloadRecording = () => {
    if (recordedChunksRef.current.length === 0) return;

    const blob = new Blob(recordedChunksRef.current, {
      type: "video/webm"
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `call-recording-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    recordedChunksRef.current = [];
  };
  /* ================= SIGNALR ================= */

  useEffect(() => {
    const init = async () => {
      //  register handlers FIRST
      connection.on("IncomingCall", (cid: string) => {
        console.log("IncomingCall from", cid);
        setCallerId(cid);
        setIncoming(true);
      });

      connection.on("CallAccepted", async (target: string) => {
        try {
          console.log("CallAccepted");

          const stream = await startCamera();
          setCallAccepted(true);
          await startOffer(target, stream);
          startTimer();
          monitorConnectionQuality();
          if (callTimeoutRef.current) {
            clearTimeout(callTimeoutRef.current);
          }
        } catch (err) {
          console.error("CallAccepted error:", err);
        }
      });

      connection.on("OnlineUsers", (users: string[]) => {
        setOnlineUsers(users);
      });

      connection.on("ReceiveOffer", async ({ offer, from }: any) => {
        try {
          console.log("ReceiveOffer");

          const stream = await startCamera();
          setCallAccepted(true);
          await handleOffer(offer, from, stream);
          startTimer();
          monitorConnectionQuality();
        } catch (err) {
          console.error("ReceiveOffer error:", err);
        }
      });

      connection.on("ReceiveAnswer", async (answer: any) => {
        console.log("ReceiveAnswer");
        const peer = getPeer();
        if (peer) await peer.setRemoteDescription(answer);
      });

      connection.on("ReceiveIceCandidate", async (candidate: any) => {
        const peer = getPeer();
        if (peer) await peer.addIceCandidate(candidate);
      });

      connection.on("CallEnded", endCallLocal);

      connection.onclose((err) => {
        console.error("SignalR closed", err);
      });

      //  THEN start connection
      await startConnection();

      //  THEN join room
      await connection.invoke("JoinRoom", roomId, role);


    }
    init();

    //  cleanup (VERY IMPORTANT)
    return () => {
      connection.off("IncomingCall");
      connection.off("CallAccepted");
      connection.off("ReceiveOffer");
      connection.off("ReceiveAnswer");
      connection.off("ReceiveIceCandidate");
      connection.off("CallEnded");

      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }

      closePeer();
      stopTimer();
    };
  }, []);

  /* ================= CALL FLOW ================= */

  const initiateCall = async () => {
    if (!roomId) {
      alert("Room not found");
      return;
    }

    await connection.invoke("InitiateCall", roomId);

    callTimeoutRef.current = window.setTimeout(() => {
      if (!callAccepted) {
        alert("Call not answered");
        endCall();
      }
    }, 30000);
  };

  const startOffer = async (target: string, stream: MediaStream) => {
    const peer = createPeer(setRemoteStream);
    stream.getTracks().forEach((track) =>
      peer.addTrack(track, stream)
    );

    peer.onicecandidate = (e) => {
      if (e.candidate)
        connection.invoke("SendIceCandidate", e.candidate, target);
    };

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await connection.invoke("SendOffer", offer, target);
  };

  const handleOffer = async (offer: any, from: string, stream: MediaStream) => {
    const peer = createPeer(setRemoteStream);
    stream.getTracks().forEach((track) =>
      peer.addTrack(track, stream)
    );

    peer.onicecandidate = (e) => {
      if (e.candidate)
        connection.invoke("SendIceCandidate", e.candidate, from);
    };

    await peer.setRemoteDescription(offer);
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    await connection.invoke("SendAnswer", answer, from);
  };

  const acceptCall = async () => {

    setIncoming(false);

    // SignalR accept (WebRTC)
    await connection.invoke("AcceptCall", callerId);

    // Update database
    if (sessionId) {
      await fetch(`https://localhost:7028/api/call/accept/${sessionId}`, {
        method: "POST"
      });
    }
  };

  /* ================= CONTROLS ================= */

  const toggleMute = () => {
    localStream?.getAudioTracks().forEach((track) => {
      track.enabled = muted;
    });
    setMuted((prev) => !prev);
  };

  const toggleVideo = () => {
    localStream?.getVideoTracks().forEach((track) => {
      track.enabled = videoOff;
    });
    setVideoOff((prev) => !prev);
  };

  const endCallLocal = () => {
    stopTimer();

    localStream?.getTracks().forEach(track => track.stop());
    remoteStream?.getTracks().forEach(track => track.stop());

    if (pipRef.current) pipRef.current.srcObject = null;
    if (remoteRef.current) remoteRef.current.srcObject = null;
    if (qualityIntervalRef.current) {
      clearInterval(qualityIntervalRef.current);
      qualityIntervalRef.current = null;
    }

    if (isRecording) {
      stopScreenRecording();
    }

    closePeer();

    setCallAccepted(false);
    setIncoming(false);
    setLocalStream(null);
    setRemoteStream(null);

    if (role === "consumer") {
      setTimeout(() => navigate("/"), 2000);
    }
  };

  const endCall = async () => {

    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    await connection.invoke("EndCall", roomId);

    if (sessionId) {
      await fetch(`https://localhost:7028/api/call/end/${sessionId}`, {
        method: "POST"
      });
    }

    endCallLocal();
  };

  /* ================= PIP DRAG ================= */

  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    offset.current = {
      x: e.clientX - pipPosition.x,
      y: e.clientY - pipPosition.y
    };
  };

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!dragging) return;

      const newX = e.clientX - offset.current.x;
      const newY = e.clientY - offset.current.y;

      setPipPosition({
        x: newX,
        y: newY
      });
    };

    const up = () => {
      setDragging(false);

      // SNAP TO EDGE
      const snapX =
        pipPosition.x < window.innerWidth / 2 ? 20 : window.innerWidth - 160;
      setPipPosition((prev) => ({ ...prev, x: snapX }));
    };

    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);

    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [dragging, pipPosition]);

  /* ================= STREAM BIND ================= */

  useEffect(() => {
    if (remoteRef.current && remoteStream)
      remoteRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  useEffect(() => {
    if (pipRef.current && localStream)
      pipRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    const peer = getPeer();
    if (!peer) return;

    const handleIceChange = () => {
      if (peer.iceConnectionState === "connected" ||
        peer.iceConnectionState === "completed") {
        console.log("ICE connected — starting signal monitor");
        monitorConnectionQuality();
      }
    };

    peer.addEventListener("iceconnectionstatechange", handleIceChange);

    return () => {
      peer.removeEventListener("iceconnectionstatechange", handleIceChange);
    };
  }, [remoteStream]);

  const formatTime = () =>
    `${Math.floor(timer / 60)}:${(timer % 60)
      .toString()
      .padStart(2, "0")}`;

  const monitorConnectionQuality = () => {
    const peer = getPeer();
    if (!peer) return;

    // Clear previous if exists
    if (qualityIntervalRef.current) {
      clearInterval(qualityIntervalRef.current);
    }

    qualityIntervalRef.current = window.setInterval(async () => {
      try {
        const activePeer = getPeer();
        if (!activePeer || activePeer.connectionState === "closed") {
          return;
        }

        const stats = await activePeer.getStats();

        let packetsLost = 0;
        let packetsReceived = 0;
        let jitter = 0;
        let rtt = 0;

        stats.forEach(report => {
          if (report.type === "inbound-rtp" && report.kind === "video") {
            packetsLost = report.packetsLost || 0;
            packetsReceived = report.packetsReceived || 0;
            jitter = report.jitter || 0;
          }

          if (report.type === "candidate-pair" && report.state === "succeeded") {
            rtt = report.currentRoundTripTime || 0;
          }
        });

        const lossRate =
          packetsReceived > 0 ? packetsLost / packetsReceived : 0;

        let level = 4;

        if (lossRate > 0.1 || rtt > 0.5 || jitter > 0.2) {
          level = 1;
        } else if (lossRate > 0.05 || rtt > 0.3) {
          level = 2;
        } else if (lossRate > 0.02 || rtt > 0.15) {
          level = 3;
        }

        setSignalLevel(level);
      } catch (err) {
        console.warn("Stats error (peer probably closed)", err);
      }
    }, 2000);
  };


  return (
    <div className="vcall-container">
      <IncomingCallModal
        visible={incoming}
        onAccept={acceptCall}
        onReject={() => setIncoming(false)}
      />

      {!callAccepted && (
        <div className="waiting-screen">
          {role === "consumer" ? (
            <>
              <h2>Calling {astrologerName}...</h2>
              <button className="btn-call" onClick={initiateCall}>
                📞 Start Call
              </button>
            </>
          ) : (<>
            <div className="astro-overlay">
              <div className="astro-profile-card">

                {/* Avatar Section */}
                <div className="astro-avatar-wrapper">
                  <img
                    src="https://i.pravatar.cc/150?img=12"   // replace with real image
                    alt="Astrologer"
                    className="astro-avatar"
                  />
                  <span className="online-indicator"></span>
                  <span className="experience-badge">15+ Years</span>
                </div>

                <h2 className="astro-name">Pandit Sharma</h2>

                {/* Rating */}
                <div className="astro-rating">
                  ⭐ ⭐ ⭐ ⭐ ⭐
                  <span className="rating-count">(4.9)</span>
                </div>

                <p className="astro-status">
                  Waiting for Incoming Call...
                </p>

                <div className="ring-loader"></div>
              </div>
            </div>
          </>
          )}
        </div>
      )}

      {callAccepted && (
        <>
          <div className={`top-bar ${callAccepted ? "show" : ""}`}>
            <div className="top-left">
              <div className="user-info">
                <span className="online-dot"></span>

                <div className="name-block">
                  <span className="user-name">{astrologerName}</span>
                  <span className="rating">⭐ 4.9</span>
                </div>

                {isRecording && (
                  <span className="recording-badge">
                    REC
                  </span>
                )}
              </div>
            </div>

            <div className="top-center">
              <div className="call-timer">
                {formatTime()}
              </div>
            </div>

            <div className="top-right">

              {role === "consumer" && (
                <div className={`wallet-badge ${wallet < 50 ? "low" : ""}`}>
                  ₹ {wallet}
                </div>
              )}
              <div className="network-bars">
                {[0, 1, 2, 3].map(i => (
                  <span
                    key={i}
                    className={`bar ${signalLevel > i ? "active" : ""}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="remote-stage">
            <video
              ref={remoteRef}
              autoPlay
              playsInline
              className="remote-video"
            />
          </div>
          <video
            ref={pipRef}
            autoPlay
            muted
            playsInline
            className="pip-video"
            onMouseDown={handleMouseDown}
            onDoubleClick={() => setIsSwapped((prev) => !prev)}
            style={{ left: pipPosition.x, top: pipPosition.y }}
          />

          <div className="control-bar">
            <button onClick={toggleMute}>
              {muted ? <FiMicOff /> : <FiMic />}
            </button>

            <button className="" onClick={toggleVideo}>
              {videoOff ? <FiVideoOff /> : <FiVideo />}
            </button>

            <button
              className={isRecording ? "recording-active" : ""}
              onClick={isRecording ? stopScreenRecording : startScreenRecording}
            >
              <FiMonitor />
            </button>

            <button className="end" onClick={endCall}>
              <FiPhoneOff />
            </button>
          </div>
        </>
      )}
    </div>
  );
}