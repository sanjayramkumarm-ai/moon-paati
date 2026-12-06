"use client";

import { useEffect, useState } from "react";
import { getProfile } from "../lib/api";
import { RECIPES } from "../content/gameContent";

export default function RecipeList() {
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    getProfile()
      .then((profile) => {
        setLoggedIn(profile !== null);
        setUnlocked(profile ? profile.unlockedRecipes : []);
      })
      .catch(() => setLoggedIn(false));
  }, []);

  return (
    <>
      {loggedIn === false && <p className="hub-note">Log in to see the recipes you have unlocked.</p>}
      <div className="hub-grid hub-grid-3">
        {RECIPES.map((recipe) => {
          const isUnlocked = unlocked.includes(recipe.id);
          return (
            <div key={recipe.id} className={isUnlocked ? "hub-card" : "hub-card hub-card-soon"}>
              <div className="hub-meta">
                <span className={isUnlocked ? "hub-tag" : "hub-tag hub-tag-locked"}>
                  {isUnlocked ? "Unlocked" : "Locked"}
                </span>
              </div>
              <h3>{recipe.name}</h3>
              <p>{isUnlocked ? recipe.ingredients.join(", ") : "Complete missions to unlock."}</p>
            </div>
          );
        })}
      </div>
    </>
  );
}
