"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser } from "../lib/api";
import "../app/auth.css";

export default function DashboardWelcome() {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (!active) return;
        if (user) setName(user.username);
        else router.replace("/login");
      })
      .catch(() => {
        // API unreachable: stay on the page rather than bouncing the player.
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (!name) return null;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", margin: "0 0 16px" }}>
      <span className="hub-note" style={{ margin: 0 }}>Welcome back, {name}.</span>
      <Link href="/profile" className="auth-btn">Profile</Link>
      <Link href="/settings" className="auth-btn">Settings</Link>
    </div>
  );
}
