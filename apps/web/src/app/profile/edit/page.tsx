import Link from "next/link";
import "../../hub.css";
import EditProfileForm from "../../../components/EditProfileForm";

export default function EditProfilePage() {
  return (
    <main className="hub">
      <Link href="/profile" className="hub-back">Back to profile</Link>
      <h1 className="hub-title">Edit profile</h1>
      <p className="hub-lead">Change your username.</p>
      <EditProfileForm />
    </main>
  );
}
