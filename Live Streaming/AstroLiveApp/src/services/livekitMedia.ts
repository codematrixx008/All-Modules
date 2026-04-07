import { createLocalTracks, Room, RoomEvent, Track } from 'livekit-client';

export type HostConnectArgs = {
  url: string;
  token: string;
  localVideoEl: HTMLVideoElement;
};

export type ViewerConnectArgs = {
  url: string;
  token: string;
  remoteVideoEl: HTMLVideoElement;
};

export class LiveKitMediaSession {
  private room: Room | null = null;

  async connectAsHost(args: HostConnectArgs) {
    this.room = new Room();
    await this.room.connect(args.url, args.token);

    const localTracks = await createLocalTracks({ audio: true, video: true });
    for (const track of localTracks) {
      await this.room.localParticipant.publishTrack(track);
      if (track.kind === Track.Kind.Video) {
        track.attach(args.localVideoEl);
        args.localVideoEl.muted = true;
        args.localVideoEl.playsInline = true;
        void args.localVideoEl.play().catch(() => undefined);
      }
    }
  }

  async connectAsViewer(args: ViewerConnectArgs) {
    this.room = new Room();

    this.room.on(RoomEvent.TrackSubscribed, (track) => {
      if (track.kind === Track.Kind.Video) {
        track.attach(args.remoteVideoEl);
        args.remoteVideoEl.playsInline = true;
        void args.remoteVideoEl.play().catch(() => undefined);
      }

      if (track.kind === Track.Kind.Audio) {
        const element = track.attach();
        element.autoplay = true;
      }
    });

    await this.room.connect(args.url, args.token);
  }

  disconnect() {
    this.room?.disconnect();
    this.room = null;
  }
}
