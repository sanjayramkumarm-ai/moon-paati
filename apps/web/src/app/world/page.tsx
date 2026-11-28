import Link from "next/link";

const places = [
  ["01", "The Lunar Settlement", "Explore the paths, shelters and hidden corners of the Moon."],
  ["02", "Paati's Kitchen", "Step inside a warm little kitchen in a world far from Earth."],
  ["03", "The Greenhouse", "Grow fresh ingredients under the glow of lunar lights."],
  ["04", "The Crystal Caves", "Discover mysterious formations and hidden resources."],
  ["05", "The Supply Outpost", "Collect tools and ingredients for your next adventure."],
  ["06", "The Observation Deck", "Look across the lunar horizon and watch Earth rise."],
];

export default function WorldPage() {
  return (
    <main className="mp-subpage">
      <p className="mp-eyebrow">YOUR NEW HOME</p>
      <h1>A little world with <em>a lot to discover.</em></h1>
      <p className="mp-intro">
        From Paati's kitchen to the quiet lunar landscape, every place has
        something waiting to be found.
      </p>
      <div className="mp-grid">
        {places.map(([number, title, description]) => (
          <article className="mp-place" key={number}>
            <span className="mp-number">{number}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </div>
      <Link className="mp-button" href="/how-to-play">Start your journey →</Link>
    </main>
  );
}
