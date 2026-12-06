"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AUTH_EVENT, getCurrentUser, logout } from "../lib/api";
import type { User } from "../lib/api";
import "../app/auth.css";

export default function AuthLinks() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const refresh = () => {
      getCurrentUser()
        .then((current) => {
          if (active) {
            setUser(current);
            setReady(true);
          }
        })
        .catch(() => {
          if (active) setReady(true);
        });
    };

    refresh();
    window.addEventListener(AUTH_EVENT, refresh);

    return () => {
      active = false;
      window.removeEventListener(AUTH_EVENT, refresh);
    };
  }, []);

  if (!ready) return null;

  if (!user) {
    return <Link href="/login">Log in</Link>;
  }

  return (
    <span className="auth-nav">
      <span className="auth-nav-name">{user.username}</span>
      <button
        type="button"
        className="auth-nav-button"
        onClick={async () => {
          try {
            await logout();
          } finally {
            router.push("/");
          }
        }}
      >
        Log out
      </button>
    </span>
  );
}
