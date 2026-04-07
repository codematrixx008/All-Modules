import { Room } from "livekit-client";

export async function connectToRoom(
  url: string,
  token: string,
  videoEl: HTMLVideoElement,
  isHost: boolean
) {
  const room = new Room();

  await room.connect(url, token);

  if (isHost) {
    await room.localParticipant.enableCameraAndMicrophone();
  }

  room.on("trackSubscribed", (track) => {
    if (track.kind === "video") {
      track.attach(videoEl);
    }
  });

  return room;
}