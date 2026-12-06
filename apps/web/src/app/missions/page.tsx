import Link from "next/link";
import "../hub.css";
import { MISSIONS } from "../../content/gameContent";

export default function MissionsPage() {
  return (
    <main className="hub">
      <Link href="/dashboard" className="hub-back">Back to dashboard</Link>
      <h1 className="hub-title">Missions</h1>
      <p className="hub-lead">Choose a mission and start exploring.</p>

      <div className="hub-grid hub-grid-3">
        {MISSIONS.map((mission) => (
          <div key={mission.id} className={mission.available ? "hub-card" : "hub-card hub-card-soon"}>
            <div className="hub-meta">
              <span className="hub-tag">{mission.difficulty}</span>
              {!mission.available && <span className="hub-tag hub-tag-locked">Locked</span>}
            </div>
            <h3>{mission.title}</h3>
            <p>{mission.summary}</p>
            <ul>
              {mission.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
            <p>Reward: {mission.reward}</p>
            {mission.available ? (
              <Link href="/play" className="hub-btn">Start mission</Link>
            ) : (
              <span className="hub-btn hub-btn-off">Locked</span>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
