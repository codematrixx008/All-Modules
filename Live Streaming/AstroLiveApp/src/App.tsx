import { Link, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import HostDashboardPage from './pages/HostDashboardPage';
import LiveRoomPage from './pages/LiveRoomPage';

export default function App() {
  return (
    <div>
      <header className="app-header">
        <div className="container header-inner">
          <h1>Astro Live Streaming</h1>
          <nav>
            <Link to="/">Home</Link>
            <Link to="/host">Host Dashboard</Link>
          </nav>
        </div>
      </header>

      <main className="container main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/host" element={<HostDashboardPage />} />
          <Route path="/live/:id" element={<LiveRoomPage />} />
        </Routes>
      </main>
    </div>
  );
}
