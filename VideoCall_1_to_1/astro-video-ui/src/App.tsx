import { Routes, Route } from "react-router-dom";
import AstrologerListPage from "./pages/AstrologerListPage";
import VideoCallPage from "./pages/VideoCallPage";
import AstrologerDashboard from "./pages/AstrologerDashboard";
import "./App.css";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AstrologerListPage />} />
      <Route path="/videocall" element={<VideoCallPage />} />
      <Route path="/astrologer" element={<AstrologerDashboard />} />
    </Routes>
  );
}