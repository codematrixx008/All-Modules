import { useNavigate } from "react-router-dom";
import { createSession } from "../lib/callApi";
import { getConsumerProfile } from "../lib/consumerProfile";

type Props = {
  id: number;
  name: string;
  experience: string;
  speciality: string;
  image: string;
  isOnline?: boolean;
  isBusy?: boolean;
};

export default function AstrologerCard({
  id,
  name,
  experience,
  speciality,
  image,
  isOnline = false,
  isBusy = false
}: Props) {
  const navigate = useNavigate();

  const handleCall = async () => {
    const consumer = getConsumerProfile();

    if (!consumer) {
      alert("Please create your consumer profile first");
      return;
    }

    try {
      const data = await createSession({
        astrologerId: id,
        consumerId: consumer.id,
        astrologerName: name,
        consumerName: consumer.name
      });

      navigate(
        `/videocall?role=consumer&room=${data.roomId}&session=${data.id}&astroName=${encodeURIComponent(
          data.astrologerName
        )}&consumerName=${encodeURIComponent(data.consumerName)}`
      );
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Call failed");
    }
  };

  return (
    <div className="astro-card">
      <div className="image-wrapper">
        <img src={image} alt={name} className="astro-img" />
        {isOnline && <span className="online-dot"></span>}
        <span className="experience-badge">{experience}</span>
      </div>

      <h3 className="astro-name">{name}</h3>
      <p className="astro-speciality">{speciality}</p>

      <div className="astro-rating">
        {"⭐ ⭐ ⭐ ⭐ ⭐"} <span>(4.9)</span>
      </div>

      <button className="call-btn" onClick={handleCall}>
        {isBusy ? "Request Call" : "Call Now"}
      </button>
    </div>
  );
}
