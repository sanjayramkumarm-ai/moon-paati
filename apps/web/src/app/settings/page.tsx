import Link from "next/link";
import "../hub.css";
import SettingsForm from "../../components/SettingsForm";

export default function SettingsPage() {
  return (
    <main className="hub">
      <Link href="/dashboard" className="hub-back">Back to dashboard</Link>
      <h1 className="hub-title">Settings</h1>
      <p className="hub-lead">Audio, graphics and controls.</p>
      <SettingsForm />
    </main>
  );
}
