import Link from "next/link";
import "../hub.css";
import MissionList from "../../components/MissionList";

export default function MissionsPage() {
  return (
    <main className="hub">
      <Link href="/dashboard" className="hub-back">Back to dashboard</Link>
      <h1 className="hub-title">Missions</h1>
      <p className="hub-lead">Complete each mission to unlock the next one.</p>
      <MissionList />
    </main>
  );
}
