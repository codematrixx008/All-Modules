import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import {
  FiMic,
  FiMicOff,
  FiMessageSquare,
  FiMonitor,
  FiPhoneOff,
  FiVideo,
  FiVideoOff
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { deductBalance, endSession, getSession, type CallSessionDto } from "../lib/callApi";
import { connection, startConnection } from "../signalr/signalrClient";
import { createPeer, getPeer, closePeer } from "../webrtc/webrtcService";
import "./VideoCallPage.css";

const CAMERA_PREF_KEY = "vcall-camera-preferences";

type CameraPreferences = {
  consumer?: string;
  astrologer?: string;
};

export default function VideoCallPage() {
  const params = new URLSearchParams(window.location.search);
  const navigate = useNavigate();

  const sessionId = params.get("session");
  const role = params.get("role") || "consumer";
  const autoAccept = params.get("autoAccept") === "1";

  const [session, setSession] = useState<CallSessionDto | null>(null);
  const [loadingSession, setLoadingSession] = useState(Boolean(sessionId));
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [timer, setTimer] = useState(0);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [pipPosition, setPipPosition] = useState({ x: 40, y: 120 });
  const [dragging, setDragging] = useState(false);
  const [signalLevel, setSignalLevel] = useState(0);
  const [wallet, setWallet] = useState(50);
  const [isRecording, setIsRecording] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<
    { senderName: string; message: string; sentAt: string; mine: boolean }[]
  >([]);
  const [remoteMediaState, setRemoteMediaState] = useState({
    videoEnabled: true,
    audioEnabled: true
  });

  const remoteRef = useRef<HTMLVideoElement>(null);
  const pipRef = useRef<HTMLVideoElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const offset = useRef({ x: 0, y: 0 });
  const qualityIntervalRef = useRef<number | null>(null);
  const callTimeoutRef = useRef<number | null>(null);
  const autoAcceptSentRef = useRef(false);
  const callAcceptedRef = useRef(false);
  const offerStartedRef = useRef(false);
  const streamInitPromiseRef = useRef<Promise<MediaStream> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [cameraWarning, setCameraWarning] = useState<string | null>(null);

  const roomId = session?.roomId || params.get("room") || "";
  const astrologerName = session?.astrologerName || params.get("astroName") || "Astrologer";
  const consumerName = session?.consumerName || params.get("consumerName") || "Consumer";
  const localParticipantName = role === "consumer" ? consumerName : astrologerName;
  const remoteParticipantName = role === "consumer" ? astrologerName : consumerName;

  const readCameraPreferences = (): CameraPreferences => {
    try {
      const raw = window.localStorage.getItem(CAMERA_PREF_KEY);
      return raw ? (JSON.parse(raw) as CameraPreferences) : {};
    } catch {
      return {};
    }
  };

  const saveCameraPreference = (deviceId: string) => {
    const next = {
      ...readCameraPreferences(),
      [role]: deviceId
    };

    window.localStorage.setItem(CAMERA_PREF_KEY, JSON.stringify(next));
  };

  const resolvePreferredDeviceId = async () => {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((device) => device.kind === "videoinput");
    const preferences = readCameraPreferences();
    const saved = preferences[role as keyof CameraPreferences];

    if (saved && videoInputs.some((device) => device.deviceId === saved)) {
      return { deviceId: saved, videoInputs };
    }

    if (videoInputs.length > 1) {
      const index = role === "astrologer" ? 1 : 0;
      return {
        deviceId: videoInputs[index]?.deviceId ?? videoInputs[0].deviceId,
        videoInputs
      };
    }

    return {
      deviceId: videoInputs[0]?.deviceId,
      videoInputs
    };
  };

  const startCamera = async (): Promise<MediaStream> => {
    if (localStream) {
      return localStream;
    }

    if (streamInitPromiseRef.current) {
      return streamInitPromiseRef.current;
    }

    streamInitPromiseRef.current = (async () => {
      if (!window.isSecureContext) {
        throw new Error("Page is not running in secure context (HTTPS required)");
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera API not available in this browser");
      }

      const { deviceId, videoInputs } = await resolvePreferredDeviceId();

      if (videoInputs.length <= 1) {
        setCameraWarning(
          "Only one camera device is available. If both roles run on the same machine, video may flicker."
        );
      } else {
        setCameraWarning(null);
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 24, max: 30 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const currentVideoTrack = stream.getVideoTracks()[0];
      const currentSettings = currentVideoTrack?.getSettings();

      if (currentSettings?.deviceId) {
        saveCameraPreference(currentSettings.deviceId);
      }

      stream.getTracks().forEach((track) => {
        track.onended = () => {
          if (track.kind === "video") {
            setPermissionError("Camera stream ended. Please rejoin the call.");
          }
        };
      });

      setPermissionError(null);
      setLocalStream(stream);
      return stream;
    })();

    try {
      return await streamInitPromiseRef.current;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.name === "NotAllowedError"
            ? "Camera or microphone permission was blocked by browser or system."
            : error.message
          : "Unable to access camera or microphone.";
      setPermissionError(message);
      throw error;
    } finally {
      streamInitPromiseRef.current = null;
    }
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimer(0);
  };

  const endCallLocal = () => {
    stopTimer();

    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    remoteStreamRef.current?.getTracks().forEach((track) => track.stop());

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
    callAcceptedRef.current = false;
    offerStartedRef.current = false;
    streamInitPromiseRef.current = null;
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setRemoteMediaState({
      videoEnabled: true,
      audioEnabled: true
    });

    setTimeout(() => {
      if (role === "consumer") {
        navigate("/");
        return;
      }

      const astrologerId = session?.astrologerId ?? params.get("astrologerId") ?? "1";
      navigate(`/astrologer?astrologerId=${astrologerId}`);
    }, 1500);
  };

  const endCall = async () => {
    try {
      if (callTimeoutRef.current) {
        clearTimeout(callTimeoutRef.current);
        callTimeoutRef.current = null;
      }

      if (roomId) {
        await connection.invoke("EndCall", roomId);
      }

      if (sessionId) {
        await endSession(sessionId);
      }
    } catch (error) {
      console.error("End call failed", error);
    } finally {
      endCallLocal();
    }
  };

  const startTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    timerRef.current = window.setInterval(async () => {
      setTimer((prev) => {
        const newTime = prev + 1;

        if (role === "consumer" && newTime % 60 === 0 && sessionId) {
          deductBalance(sessionId)
            .then((updatedBalance) => {
              setWallet(updatedBalance);
              if (updatedBalance <= 0) {
                endCall();
              }
            })
            .catch((error) => {
              console.error("Balance deduction failed", error);
            });
        }

        return newTime;
      });
    }, 1000);
  };

  const downloadRecording = () => {
    if (recordedChunksRef.current.length === 0) return;

    const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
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

  const stopScreenRecording = () => {
    if (!mediaRecorderRef.current) return;

    if (mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }

    setIsRecording(false);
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
      ctx.drawImage(remoteVideo, 0, 0, canvas.width, canvas.height);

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
    const audioContext = new AudioContext();
    const destination = audioContext.createMediaStreamDestination();

    audioContext.createMediaStreamSource(remoteStream).connect(destination);
    audioContext.createMediaStreamSource(localStream).connect(destination);

    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...destination.stream.getAudioTracks()
    ]);

    const recorder = new MediaRecorder(combinedStream, { mimeType: "video/webm" });
    mediaRecorderRef.current = recorder;
    recordedChunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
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

  const monitorConnectionQuality = () => {
    const peer = getPeer();
    if (!peer) return;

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

        stats.forEach((report) => {
          if (report.type === "inbound-rtp" && report.kind === "video") {
            packetsLost = report.packetsLost || 0;
            packetsReceived = report.packetsReceived || 0;
            jitter = report.jitter || 0;
          }

          if (report.type === "candidate-pair" && report.state === "succeeded") {
            rtt = report.currentRoundTripTime || 0;
          }
        });

        const lossRate = packetsReceived > 0 ? packetsLost / packetsReceived : 0;
        let level = 4;

        if (lossRate > 0.1 || rtt > 0.5 || jitter > 0.2) {
          level = 1;
        } else if (lossRate > 0.05 || rtt > 0.3) {
          level = 2;
        } else if (lossRate > 0.02 || rtt > 0.15) {
          level = 3;
        }

        setSignalLevel(level);
      } catch (error) {
        console.warn("Connection quality monitor stopped", error);
      }
    }, 2000);
  };

  const startOffer = async (target: string, stream: MediaStream) => {
    offerStartedRef.current = true;
    const peer = createPeer(setRemoteStream);
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        connection.invoke("SendIceCandidate", event.candidate, target);
      }
    };

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await connection.invoke("SendOffer", offer, target);
  };

  const handleOffer = async (offer: RTCSessionDescriptionInit, from: string, stream: MediaStream) => {
    const peer = createPeer(setRemoteStream);
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        connection.invoke("SendIceCandidate", event.candidate, from);
      }
    };

    await peer.setRemoteDescription(offer);
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    await connection.invoke("SendAnswer", answer, from);
  };

  const beginOfferIfNeeded = async (target: string) => {
    if (offerStartedRef.current) {
      return;
    }

    offerStartedRef.current = true;

    try {
      const stream = localStream ?? (await startCamera());

      setCallAccepted(true);
      callAcceptedRef.current = true;

      await startOffer(target, stream);
      startTimer();
      monitorConnectionQuality();

      if (callTimeoutRef.current) {
        clearTimeout(callTimeoutRef.current);
        callTimeoutRef.current = null;
      }
    } catch (error) {
      offerStartedRef.current = false;
      throw error;
    }
  };

  const sendParticipantState = async (
    kind: "video" | "audio",
    isEnabled: boolean
  ) => {
    if (!roomId || connection.state !== "Connected") {
      return;
    }

    try {
      await connection.invoke("SendParticipantState", roomId, kind, isEnabled);
    } catch (error) {
      console.error("Failed to send participant state", error);
    }
  };

  const sendChatMessage = async () => {
    const text = chatInput.trim();
    if (!text || !roomId) {
      return;
    }

    try {
      await connection.invoke("SendChatMessage", roomId, localParticipantName, text);
      setChatInput("");
    } catch (error) {
      console.error("Send chat failed", error);
    }
  };

  const scrollChatToBottom = (behavior: ScrollBehavior = "smooth") => {
    chatEndRef.current?.scrollIntoView({ behavior, block: "end" });
  };

  useEffect(() => {
    if (!sessionId) {
      setLoadingSession(false);
      return;
    }

    let cancelled = false;

    getSession(sessionId)
      .then((data) => {
        if (!cancelled) {
          setSession(data);
        }
      })
      .catch((error) => {
        console.error("Failed to load session", error);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  useEffect(() => {
    if (!roomId) {
      return;
    }

    let isCancelled = false;

    const init = async () => {
      connection.off("CallAccepted");
      connection.off("ReceiveOffer");
      connection.off("ReceiveAnswer");
      connection.off("ReceiveIceCandidate");
      connection.off("AstrologerReady");
      connection.off("ReceiveParticipantState");
      connection.off("ReceiveChatMessage");
      connection.off("CallEnded");

      connection.on("CallAccepted", async (target: string) => {
        try {
          if (isCancelled) return;
          await beginOfferIfNeeded(target);
        } catch (error) {
          console.error("CallAccepted error", error);
        }
      });

      connection.on("AstrologerReady", async (target: string) => {
        try {
          if (isCancelled || role !== "consumer") return;
          await beginOfferIfNeeded(target);
        } catch (error) {
          console.error("AstrologerReady error", error);
        }
      });

      connection.on("ReceiveOffer", async ({ offer, from }: { offer: RTCSessionDescriptionInit; from: string }) => {
        try {
          const stream = await startCamera();
          if (isCancelled) return;

          setCallAccepted(true);
          callAcceptedRef.current = true;
          await handleOffer(offer, from, stream);
          startTimer();
          monitorConnectionQuality();
        } catch (error) {
          console.error("ReceiveOffer error", error);
        }
      });

      connection.on("ReceiveAnswer", async (answer: RTCSessionDescriptionInit) => {
        const peer = getPeer();
        if (peer) {
          await peer.setRemoteDescription(answer);
        }
      });

      connection.on("ReceiveIceCandidate", async (candidate: RTCIceCandidateInit) => {
        const peer = getPeer();
        if (peer) {
          await peer.addIceCandidate(candidate);
        }
      });

      connection.on(
        "ReceiveParticipantState",
        ({ kind, isEnabled }: { kind: "video" | "audio"; isEnabled: boolean }) => {
          setRemoteMediaState((prev) => ({
            ...prev,
            ...(kind === "video"
              ? { videoEnabled: isEnabled }
              : { audioEnabled: isEnabled })
          }));
        }
      );

      connection.on(
        "ReceiveChatMessage",
        ({ senderName, message, sentAt }: { senderName: string; message: string; sentAt: string }) => {
          const isMine = senderName === localParticipantName;

          if (!isMine) {
            setChatOpen(true);
          }

          setMessages((prev) => [
            ...prev,
            {
              senderName,
              message,
              sentAt,
              mine: isMine
            }
          ]);
        }
      );

      connection.on("CallEnded", endCallLocal);

      await startConnection();
      await connection.invoke("JoinRoom", roomId, role);

      if (role === "consumer" && !autoAccept) {
        callTimeoutRef.current = window.setTimeout(() => {
          if (!callAcceptedRef.current) {
            alert("Call not answered");
            endCall();
          }
        }, 30000);
      }

      if (role === "astrologer" && autoAccept && !autoAcceptSentRef.current) {
        autoAcceptSentRef.current = true;
        await connection.invoke("AcceptCall", roomId);
        await connection.invoke("AstrologerReady", roomId);
      }
    };

    init().catch((error) => {
      console.error("Video call setup failed", error);
    });

    return () => {
      isCancelled = true;
      connection.off("CallAccepted");
      connection.off("ReceiveOffer");
      connection.off("ReceiveAnswer");
      connection.off("ReceiveIceCandidate");
      connection.off("AstrologerReady");
      connection.off("ReceiveParticipantState");
      connection.off("ReceiveChatMessage");
      connection.off("CallEnded");

      if (callTimeoutRef.current) {
        clearTimeout(callTimeoutRef.current);
        callTimeoutRef.current = null;
      }

      closePeer();
      stopTimer();
      offerStartedRef.current = false;
    };
  }, [roomId, role, autoAccept]);

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    remoteStreamRef.current = remoteStream;
  }, [remoteStream]);

  useEffect(() => {
    if (!callAccepted) {
      return;
    }

    void sendParticipantState("video", !videoOff);
    void sendParticipantState("audio", !muted);
  }, [callAccepted]);

  useEffect(() => {
    if (messages.length === 0) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      scrollChatToBottom(messages.length === 1 ? "auto" : "smooth");
    }, 60);

    return () => window.clearTimeout(timeoutId);
  }, [messages, chatOpen]);

  useEffect(() => {
    if (remoteRef.current && remoteStream) {
      remoteRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    if (pipRef.current && localStream) {
      pipRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    const move = (event: MouseEvent) => {
      if (!dragging) return;

      setPipPosition({
        x: event.clientX - offset.current.x,
        y: event.clientY - offset.current.y
      });
    };

    const up = () => {
      if (!dragging) return;

      setDragging(false);
      const snapX = pipPosition.x < window.innerWidth / 2 ? 20 : window.innerWidth - 160;
      setPipPosition((prev) => ({ ...prev, x: snapX }));
    };

    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);

    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [dragging, pipPosition.x]);

  const handleMouseDown = (event: ReactMouseEvent) => {
    setDragging(true);
    offset.current = {
      x: event.clientX - pipPosition.x,
      y: event.clientY - pipPosition.y
    };
  };

  const toggleMute = () => {
    localStream?.getAudioTracks().forEach((track) => {
      track.enabled = muted;
    });
    setMuted((prev) => {
      const next = !prev;
      sendParticipantState("audio", !next);
      return next;
    });
  };

  const toggleVideo = () => {
    localStream?.getVideoTracks().forEach((track) => {
      track.enabled = videoOff;
    });
    setVideoOff((prev) => {
      const next = !prev;
      sendParticipantState("video", !next);
      return next;
    });
  };

  const formatTime = () =>
    `${Math.floor(timer / 60)}:${(timer % 60).toString().padStart(2, "0")}`;

  const formatMessageTime = (value: string) =>
    new Date(value).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });

  if (loadingSession) {
    return (
      <div className="vcall-container">
        <div className="waiting-screen">
          <h2>Loading session...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="vcall-container">
      {!callAccepted && (
        <div className="waiting-screen">
          {role === "consumer" ? (
            <>
              <h2>Calling {astrologerName}...</h2>
              <p>
                {session?.astrologerBusy
                  ? `${astrologerName} is busy right now. Your request has been saved and they can call you back anytime.`
                  : session?.astrologerOnline === false
                  ? `${astrologerName} dashboard is not online yet.`
                  : `${astrologerName} will see the call request automatically.`}
              </p>
              {session?.astrologerBusy && (
                <button className="btn-call" onClick={() => navigate("/")}>
                  Go Back
                </button>
              )}
              {permissionError && <p>{permissionError}</p>}
              {cameraWarning && <p>{cameraWarning}</p>}
            </>
          ) : (
            <div className="astro-overlay">
              <div className="astro-profile-card">
                <div className="astro-avatar-wrapper">
                  <img
                    src="https://i.pravatar.cc/150?img=12"
                    alt="Astrologer"
                    className="astro-avatar"
                  />
                  <span className="online-indicator"></span>
                  <span className="experience-badge">Live</span>
                </div>

                <h2 className="astro-name">{astrologerName}</h2>
                <div className="astro-rating">
                  {"⭐ ⭐ ⭐ ⭐ ⭐"} <span className="rating-count">(4.9)</span>
                </div>
                <p className="astro-status">Connecting call with {consumerName}...</p>
                {permissionError && <p className="astro-status">{permissionError}</p>}
                {cameraWarning && <p className="astro-status">{cameraWarning}</p>}
                <div className="ring-loader"></div>
              </div>
            </div>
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
                  <span className="user-name">
                    {role === "consumer" ? astrologerName : consumerName}
                  </span>
                  <span className="rating">⭐ 4.9</span>
                </div>
                {isRecording && <span className="recording-badge">REC</span>}
              </div>
            </div>

            <div className="top-center">
              <div className="call-timer">{formatTime()}</div>
            </div>

            <div className="top-right">
              {role === "consumer" && (
                <div className={`wallet-badge ${wallet < 50 ? "low" : ""}`}>₹ {wallet}</div>
              )}

              <div className="network-bars">
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    className={`bar ${signalLevel > index ? "active" : ""}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="remote-stage">
            {(!remoteMediaState.videoEnabled || !remoteStream) && (
              <div className="participant-placeholder">
                <div className="participant-circle">{remoteParticipantName.charAt(0)}</div>
                <div className="participant-title">{remoteParticipantName}</div>
                <div className="participant-subtitle">
                  {!remoteMediaState.videoEnabled ? "Camera is off" : "Connecting video..."}
                </div>
                {!remoteMediaState.audioEnabled && (
                  <div className="participant-badge">Microphone muted</div>
                )}
              </div>
            )}

            {remoteMediaState.audioEnabled === false && remoteMediaState.videoEnabled && (
              <div className="audio-muted-banner">{remoteParticipantName} muted microphone</div>
            )}

            <video
              ref={remoteRef}
              autoPlay
              playsInline
              className={`remote-video ${
                remoteMediaState.videoEnabled && remoteStream ? "visible" : "hidden"
              }`}
            />
          </div>

          <div
            className="pip-shell"
            onMouseDown={handleMouseDown}
            style={{ left: pipPosition.x, top: pipPosition.y }}
          >
            <video
              ref={pipRef}
              autoPlay
              muted
              playsInline
              className={`pip-video ${videoOff || !localStream ? "hidden" : "visible"}`}
            />

            {(videoOff || !localStream) && (
              <div className="pip-placeholder">
                <div className="pip-avatar">{localParticipantName.charAt(0)}</div>
                <div className="pip-name">{localParticipantName}</div>
              </div>
            )}

            {muted && (
              <div className="pip-muted-badge">
                <FiMicOff />
              </div>
            )}
          </div>

          <div className="control-bar">
            <button onClick={toggleMute}>{muted ? <FiMicOff /> : <FiMic />}</button>

            <button onClick={toggleVideo}>{videoOff ? <FiVideoOff /> : <FiVideo />}</button>

            <button onClick={() => setChatOpen((prev) => !prev)}>
              <FiMessageSquare />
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

          <div className={`chat-panel ${chatOpen ? "open" : ""}`}>
            <div className="chat-header">
              <span>Chat</span>
              <button className="chat-close" onClick={() => setChatOpen(false)}>
                Close
              </button>
            </div>

            <div className="chat-messages">
              {messages.length === 0 ? (
                <div className="chat-empty">No messages yet</div>
              ) : (
                messages.map((item, index) => (
                  <div
                    key={`${item.sentAt}-${index}`}
                    className={`chat-bubble ${item.mine ? "mine" : ""}`}
                  >
                    <div className="chat-meta">
                      <div className="chat-sender">{item.mine ? "You" : item.senderName}</div>
                      <div className="chat-time">{formatMessageTime(item.sentAt)}</div>
                    </div>
                    <div>{item.message}</div>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="chat-input-row">
              <input
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    void sendChatMessage();
                  }
                }}
                placeholder="Type a message"
              />
              <button onClick={() => void sendChatMessage()}>Send</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
