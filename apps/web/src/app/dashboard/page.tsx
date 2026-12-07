import Link from "next/link";
import ProfilePanel from "../../components/ProfilePanel";
import DashboardWelcome from "../../components/DashboardWelcome";
import "../hub.css";

export default function DashboardPage() {
  return (
    <main className="hub">
      <p className="hub-eyebrow">LUNAR SETTLEMENT - SECTOR 01</p>
      <h1 className="hub-title">Welcome back, astronaut</h1>
      <p className="hub-lead">Paati is waiting in the kitchen. Choose what to do next.</p>

      <div className="hub-grid hub-grid-2">
        <Link href="/play" className="hub-card">
          <h2>Start mission</h2>
          <p>Vegetable Hunt: gather ingredients and cook with Paati.</p>
          <span className="hub-btn">Play</span>
        </Link>
        <div className="hub-card hub-card-soon">
          <h2>Play multiplayer</h2>
          <p>Cook together with friends in a shared room.</p>
          <span className="hub-btn hub-btn-off">Coming soon</span>
        </div>
      </div>

      <div className="hub-grid hub-grid-3">
        <Link href="/missions" className="hub-card">
          <h3>Missions</h3>
          <p>Browse and start missions.</p>
        </Link>
        <Link href="/recipes" className="hub-card">
          <h3>Recipe book</h3>
          <p>See unlocked and locked recipes.</p>
        </Link>
        <div className="hub-card hub-card-soon">
          <h3>Inventory</h3>
          <p>Coming soon.</p>
        </div>
      </div>

      <DashboardWelcome />
      <ProfilePanel />
    </main>
  );
}
