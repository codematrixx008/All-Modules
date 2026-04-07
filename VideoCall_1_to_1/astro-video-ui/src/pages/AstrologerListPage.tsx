import astrologers from "../data/astrologers.json";
import AstrologerCard from "../components/AstrologerCard";
import "./AstrologerListPage.css";

export default function AstrologerListPage() {
  return (
    <div className="astro-list-container">
      <div className="astro-header">
        <h2 className="astro-heading">
          🔮 Connect With Expert Astrologers
        </h2>
       
      </div>

      <div className="astro-grid">
        {astrologers.map(a => (
          <AstrologerCard
            key={a.id}
            {...a}
            isOnline={true}
          />
        ))}
      </div>
    </div>
  );
}