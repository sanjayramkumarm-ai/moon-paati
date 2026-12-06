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

  useEffect(() => {
    let active = true;

    const refresh = () => {
      getCurrentUser()
        .then((current) => {
          if (active) setUser(current);
        })
        .catch(() => {
          if (active) setUser(null);
        });
    };

    refresh();
    window.addEventListener(AUTH_EVENT, refresh);

    return () => {
      active = false;
      window.removeEventListener(AUTH_EVENT, refresh);
    };
  }, []);

  if (!user) {
    return (
      <Link href="/login" className="auth-btn">
        Log in
      </Link>
    );
  }

  return (
    <span className="auth-nav">
      <span className="auth-nav-name">{user.username}</span>
      <button
        type="button"
        className="auth-btn"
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
