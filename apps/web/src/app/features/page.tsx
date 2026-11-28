import Link from "next/link";

const features = [
  ["01", "Lunar Exploration", "Discover a lunar settlement filled with places to explore."],
  ["02", "Greenhouse Gardening", "Grow ingredients and care for your little lunar garden."],
  ["03", "Paati's Recipes", "Discover familiar flavours and traditional recipes."],
  ["04", "Interactive Cooking", "Prepare meals through a step-by-step cooking experience."],
  ["05", "Story Adventures", "Meet characters and uncover the story behind the settlement."],
  ["06", "A Living World", "Experience a world designed around discovery, warmth and wonder."],
];

export default function FeaturesPage() {
  return (
    <main className="mp-subpage">
      <p className="mp-eyebrow">MORE THAN AN ADVENTURE</p>
      <h1>A universe of little <em>moments.</em></h1>
      <p className="mp-intro">
        A lunar world built around exploration, gardening, cooking and the
        feeling of being at home.
      </p>
      <div className="mp-grid">
        {features.map(([number, title, description]) => (
          <article className="mp-place" key={number}>
            <span className="mp-number">{number}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </div>
      <Link className="mp-button" href="/world">Explore the world →</Link>
    </main>
  );
}
