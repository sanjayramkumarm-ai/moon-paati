"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProfile } from "../lib/api";
import type { PlayerProfile } from "../lib/api";
import { MISSIONS } from "../content/gameContent";

// Missions whose gameplay exists in /play. Stage 2 adds the other two.
const PLAYABLE = ["vegetable-hunt", "kitchen-setup", "special-recipe"];

export default function MissionList() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getProfile()
      .then((current) => {
        if (!active) return;
        setProfile(current);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (failed) return <p className="hub-note">Could not load your progress. Is the API running?</p>;
  if (!loaded) return <p className="hub-note">Loading missions...</p>;

  const done = (id: string) => profile?.completedMissions.find((m) => m.missionId === id);

  return (
    <>
      {!profile && <p className="hub-note">Log in to save your progress and unlock the next missions.</p>}

      <div className="hub-grid hub-grid-3">
        {MISSIONS.map((mission, index) => {
          const result = done(mission.id);
          const previous = index > 0 ? MISSIONS[index - 1] : undefined;
          const unlocked = index === 0 || (previous !== undefined && done(previous.id) !== undefined);
          const playable = PLAYABLE.includes(mission.id);

          return (
            <div key={mission.id} className={unlocked ? "hub-card" : "hub-card hub-card-soon"}>
              <div className="hub-meta">
                <span className="hub-tag">{mission.difficulty}</span>
                {!unlocked && <span className="hub-tag hub-tag-locked">Locked</span>}
                {result && <span className="hub-tag">Completed {"★".repeat(result.stars) + "☆".repeat(3 - result.stars)}</span>}
              </div>
              <h3>{mission.title}</h3>
              <p>{mission.summary}</p>
              <ul>
                {mission.objectives.map((objective) => (
                  <li key={objective}>{objective}</li>
                ))}
              </ul>
              <p>Reward: {mission.reward}</p>

              {!unlocked ? (
                <span className="hub-btn hub-btn-off">Locked</span>
              ) : playable ? (
                <Link
                  href={"/play?mission=" + mission.id}
                  prefetch={false}
                  className="hub-btn"
                  onClick={(event) => {
                    event.preventDefault();
                    window.location.assign("/play?mission=" + mission.id);
                  }}
                >
                  {result ? "Play again" : "Start mission"}
                </Link>
              ) : (
                <span className="hub-btn hub-btn-off">Gameplay coming next</span>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
