"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser } from "../lib/api";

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
  return <p className="hub-note">Welcome back, {name}.</p>;
}
