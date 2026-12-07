import Link from "next/link";
import "../hub.css";
import ProfileView from "../../components/ProfileView";

export default function ProfilePage() {
  return (
    <main className="hub">
      <Link href="/dashboard" className="hub-back">Back to dashboard</Link>
      <h1 className="hub-title">Profile</h1>
      <p className="hub-lead">Your level, missions and recipes.</p>
      <ProfileView />
    </main>
  );
}
