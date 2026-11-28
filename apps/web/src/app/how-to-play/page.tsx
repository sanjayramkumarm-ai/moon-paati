import Link from "next/link";

const steps = [
  ["01", "Explore", "Walk around the lunar settlement and discover new places."],
  ["02", "Gather", "Collect ingredients, supplies and useful resources."],
  ["03", "Grow", "Care for the greenhouse and grow fresh ingredients."],
  ["04", "Prepare", "Get your kitchen ready and choose a recipe."],
  ["05", "Cook", "Follow the cooking steps and prepare a meal with Paati."],
  ["06", "Discover", "Unlock more stories, recipes and places as you progress."],
];

export default function HowToPlayPage() {
  return (
    <main className="mp-subpage">
      <p className="mp-eyebrow">YOUR FIRST STEPS</p>
      <h1>Every great adventure starts <em>somewhere.</em></h1>
      <p className="mp-intro">
        Explore, collect, grow and cook. Take your time and enjoy the journey.
      </p>
      <div className="mp-grid">
        {steps.map(([number, title, description]) => (
          <article className="mp-place" key={number}>
            <span className="mp-number">{number}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </div>
      <p className="mp-note">
        The playable game is currently under development. These steps describe
        the planned gameplay experience.
      </p>
      <Link className="mp-button" href="/">Return to base →</Link>
    </main>
  );
}
