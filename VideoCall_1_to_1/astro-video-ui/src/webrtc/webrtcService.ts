let peer: RTCPeerConnection | null = null;

export const createPeer = (onTrack: (stream: MediaStream) => void) => {

  if (peer) {
    peer.close();
  }

  peer = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" }
    ],
    iceCandidatePoolSize: 10
  });

  peer.ontrack = (event) => {
    if (event.streams && event.streams[0]) {
      onTrack(event.streams[0]);
    }
  };

  peer.onconnectionstatechange = () => {
    console.log("Connection state:", peer?.connectionState);
  };

  peer.oniceconnectionstatechange = () => {
    console.log("ICE state:", peer?.iceConnectionState);
  };

  return peer;
};

export const getPeer = () => peer;

export const closePeer = () => {
  if (peer) {
    peer.ontrack = null;
    peer.onicecandidate = null;
    peer.close();
    peer = null;
  }
};