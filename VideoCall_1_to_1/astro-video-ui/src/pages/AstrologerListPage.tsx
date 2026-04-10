import { useEffect, useMemo, useState, type CSSProperties } from "react";
import AstrologerCard from "../components/AstrologerCard";
import astrologers from "../data/astrologers.json";
import {
  getAstrologerAvailability,
  type AstrologerAvailabilityDto
} from "../lib/callApi";
import {
  getConsumerProfile,
  saveConsumerProfile
} from "../lib/consumerProfile";
import "./AstrologerListPage.css";

export default function AstrologerListPage() {
  const [profileName, setProfileName] = useState("");
  const [consumerName, setConsumerName] = useState(() => getConsumerProfile()?.name ?? "");
  const [availability, setAvailability] = useState<Record<number, AstrologerAvailabilityDto>>({});

  const activeAstrologers = useMemo(
    () =>
      astrologers.filter((item) => availability[item.id]?.isOnline),
    [availability]
  );

  const visibleAstrologers = useMemo(
    () => astrologers.filter((item) => availability[item.id]?.isOnline),
    [availability]
  );

  useEffect(() => {
    const loadAvailability = async () => {
      try {
        const data = await getAstrologerAvailability(astrologers.map((item) => item.id));
        setAvailability(
          Object.fromEntries(data.map((item) => [item.astrologerId, item]))
        );
      } catch (error) {
        console.error("Failed to load astrologer availability", error);
      }
    };

    void loadAvailability();
    const timer = window.setInterval(() => {
      void loadAvailability();
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  const handleCreateProfile = () => {
    const trimmed = profileName.trim();
    if (!trimmed) {
      alert("Please enter consumer name");
      return;
    }

    const profile = saveConsumerProfile(trimmed);
    setConsumerName(profile.name);
  };

  return (
    <div className="astro-list-container">
      {!consumerName && (
        <div style={overlay}>
          <div style={profileCard}>
            <div style={profileBadge}>Consumer Profile</div>
            <h2 style={profileTitle}>Enter your name to continue</h2>
            <p style={profileText}>
              Your name will be shown to astrologers when you request a call.
            </p>
            <input
              value={profileName}
              onChange={(event) => setProfileName(event.target.value)}
              placeholder="Enter consumer name"
              style={profileInput}
            />
            <button style={profileButton} onClick={handleCreateProfile}>
              Save Profile
            </button>
          </div>
        </div>
      )}

      <div className="astro-header">
        <h2 className="astro-heading">Connect With Expert Astrologers</h2>
        <p className="astro-subheading">
          {consumerName
            ? `Welcome ${consumerName}. Choose an active astrologer to call or request a callback.`
            : "Create consumer profile to start calling."}
        </p>
      </div>

      <div style={activeWrap}>
        <div style={activeHeader}>Active Astrologers</div>
        {activeAstrologers.length === 0 ? (
          <div style={activeEmpty}>No astrologers are online right now.</div>
        ) : (
          <div style={activePills}>
            {activeAstrologers.map((item) => (
              <span key={item.id} style={activePill}>
                {item.name}
                {availability[item.id]?.isBusy ? " · Busy" : " · Available"}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="astro-grid">
        {visibleAstrologers.map((a) => (
          <AstrologerCard
            key={a.id}
            {...a}
            isOnline={availability[a.id]?.isOnline ?? false}
            isBusy={availability[a.id]?.isBusy ?? false}
          />
        ))}
      </div>
    </div>
  );
}

const overlay: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(10, 10, 15, 0.45)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000
};

const profileCard: CSSProperties = {
  width: 420,
  maxWidth: "calc(100vw - 32px)",
  padding: 28,
  borderRadius: 26,
  color: "white",
  background:
    "linear-gradient(145deg, rgba(111, 33, 13, 0.98), rgba(235, 94, 24, 0.98))",
  boxShadow: "0 24px 60px rgba(0,0,0,0.3)"
};

const profileBadge: CSSProperties = {
  display: "inline-block",
  padding: "6px 12px",
  borderRadius: 999,
  background: "rgba(255,255,255,0.16)",
  fontSize: 12,
  fontWeight: 700,
  marginBottom: 12
};

const profileTitle: CSSProperties = {
  margin: "0 0 10px"
};

const profileText: CSSProperties = {
  margin: "0 0 18px",
  opacity: 0.92
};

const profileInput: CSSProperties = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: 16,
  border: "1px solid rgba(255,255,255,0.18)",
  background: "rgba(255,255,255,0.08)",
  color: "white",
  marginBottom: 14
};

const profileButton: CSSProperties = {
  width: "100%",
  border: "none",
  borderRadius: 999,
  padding: "14px 16px",
  fontWeight: 700,
  background: "white",
  color: "#7c2d12",
  cursor: "pointer"
};

const activeWrap: CSSProperties = {
  marginBottom: 24,
  padding: 18,
  borderRadius: 24,
  background: "rgba(255,255,255,0.08)",
  border: "1px solid rgba(255,255,255,0.08)"
};

const activeHeader: CSSProperties = {
  fontWeight: 700,
  marginBottom: 12
};

const activeEmpty: CSSProperties = {
  opacity: 0.8
};

const activePills: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 10
};

const activePill: CSSProperties = {
  padding: "8px 12px",
  borderRadius: 999,
  background: "rgba(255,255,255,0.14)",
  fontSize: 13,
  fontWeight: 600
};
