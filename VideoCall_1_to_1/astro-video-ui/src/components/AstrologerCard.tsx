import { useNavigate } from "react-router-dom";

type Props = {
  id: number;
  name: string;
  experience: string;
  speciality: string;
  image: string;
  isOnline?: boolean;
};

export default function AstrologerCard({
  id,
  name,
  experience,
  speciality,
  image,
  isOnline = false
}: Props) {
  const navigate = useNavigate();

  const handleCall = async () => {
    try {
      const response = await fetch(
        "https://localhost:7028/api/call/create-session",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            astrologerId: id,
            consumerId: 1,
            astrologerName: name,
            consumerName: "Rohit Mehra"
          })
        }
      );

      if (!response.ok) {
        const txt = await response.text();
        alert(txt);
        return;
      }

      const data = await response.json();

      navigate(
        `/videocall?role=consumer&room=${data.roomId}&session=${data.id}&astroName=${encodeURIComponent(
          name
        )}&consumerName=Rohit%20Mehra`
      );
    } catch (err) {
      console.error(err);
      alert("Call failed");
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
        ⭐ ⭐ ⭐ ⭐ ⭐ <span>(4.9)</span>
      </div>

      <button className="call-btn" onClick={handleCall}>
        📞 Call Now
      </button>
    </div>
  );
}