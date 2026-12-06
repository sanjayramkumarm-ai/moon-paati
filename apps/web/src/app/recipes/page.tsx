import Link from "next/link";
import "../hub.css";
import { RECIPES } from "../../content/gameContent";

export default function RecipesPage() {
  return (
    <main className="hub">
      <Link href="/dashboard" className="hub-back">Back to dashboard</Link>
      <h1 className="hub-title">Recipe book</h1>
      <p className="hub-lead">Discover and unlock traditional recipes.</p>

      <div className="hub-grid hub-grid-3">
        {RECIPES.map((recipe) => (
          <div key={recipe.id} className={recipe.unlocked ? "hub-card" : "hub-card hub-card-soon"}>
            <div className="hub-meta">
              <span className={recipe.unlocked ? "hub-tag" : "hub-tag hub-tag-locked"}>
                {recipe.unlocked ? "Unlocked" : "Locked"}
              </span>
            </div>
            <h3>{recipe.name}</h3>
            <p>{recipe.unlocked ? recipe.ingredients.join(", ") : "Complete missions to unlock."}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
