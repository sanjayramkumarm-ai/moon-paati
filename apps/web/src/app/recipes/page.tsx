import Link from "next/link";
import "../hub.css";
import RecipeList from "../../components/RecipeList";

export default function RecipesPage() {
  return (
    <main className="hub">
      <Link href="/dashboard" className="hub-back">Back to dashboard</Link>
      <h1 className="hub-title">Recipe book</h1>
      <p className="hub-lead">Discover and unlock traditional recipes.</p>
      <RecipeList />
    </main>
  );
}
