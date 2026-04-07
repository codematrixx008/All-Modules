import { useEffect, useRef } from "react";

type Props = {
  stream: MediaStream | null;
  muted?: boolean;
  label?: string;
  isActive?: boolean;
};

export default function VideoPlayer({
  stream,
  muted,
  label,
  isActive
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (ref.current && stream) {
      ref.current.srcObject = stream;
      ref.current.play().catch(() => {});
    }
  }, [stream]);

  return (
    <div className={`vcall-video-wrapper ${isActive ? "active" : ""}`}>
      <video ref={ref} autoPlay playsInline muted={muted} />
      {label && <div className="vcall-video-label">{label}</div>}
    </div>
  );
}