"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AUTH_EVENT, getCurrentUser, logout } from "../lib/api";
import type { User } from "../lib/api";
import "../app/auth.css";

export default function AuthLinks() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let active = true;

    const refresh = () => {
      getCurrentUser()
        .then((current) => {
          if (active) setUser(current);
        })
        .catch(() => {
          // Keep the current state if the API cannot be reached for a moment.
        });
    };

    refresh();

    const onAuthChanged = (event: Event) => {
      const detail = (event as CustomEvent<User | null>).detail;
      if (detail === undefined) refresh();
      else setUser(detail);
    };
    window.addEventListener(AUTH_EVENT, onAuthChanged);

    return () => {
      active = false;
      window.removeEventListener(AUTH_EVENT, onAuthChanged);
    };
  }, [pathname]);

  if (!user) {
    return (
      <Link href="/login" className="auth-btn">
        Log in
      </Link>
    );
  }

  return (
    <span className="auth-nav">
      <Link href="/profile" className="auth-btn" title="Open your profile">
        {user.username}
      </Link>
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
