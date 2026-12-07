"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getCurrentUser, updateAccount } from "../lib/api";
import type { User } from "../lib/api";
import { AVATARS } from "../lib/avatars";
import Avatar from "./Avatar";
import "../app/auth.css";

export default function EditProfileForm() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("astronaut");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((current) => {
        if (!active) return;
        if (!current) {
          router.replace("/login");
          return;
        }
        setUser(current);
        setUsername(current.username);
        setAvatar(current.avatar);
      })
      .catch(() => {
        if (active) setError("Could not load your profile. Is the API running?");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const updated = await updateAccount({ username, avatar });
      setUser(updated);
      setUsername(updated.username);
      setAvatar(updated.avatar);
      setMessage("Profile updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!user) return error ? <p className="auth-error">{error}</p> : <p className="hub-note">Loading...</p>;

  return (
    <form onSubmit={onSubmit} style={{ maxWidth: 420 }}>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p role="status" style={{ color: "#86efac", margin: "0 0 16px" }}>{message}</p>}

      <div className="auth-field">
        <span>Profile picture</span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
          {AVATARS.map((option) => {
            const selected = option.id === avatar;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                title={option.label}
                onClick={() => setAvatar(option.id)}
                style={{
                  padding: 3,
                  borderRadius: "50%",
                  border: selected ? "2px solid #f3f4f6" : "2px solid transparent",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                <Avatar id={option.id} size={52} />
              </button>
            );
          })}
        </div>
      </div>

      <label className="auth-field">
        <span>Username</span>
        <input
          type="text"
          required
          minLength={3}
          maxLength={20}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <small className="auth-hint">3 to 20 letters, numbers or underscores.</small>
      </label>

      <label className="auth-field">
        <span>Email</span>
        <input type="email" value={user.email} readOnly disabled />
      </label>

      <label className="auth-field">
        <span>Player ID</span>
        <input type="text" value={user.playerId} readOnly disabled />
        <small className="auth-hint">Your ID is permanent and cannot be changed.</small>
      </label>

      <button type="submit" className="auth-submit" disabled={busy}>
        {busy ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
