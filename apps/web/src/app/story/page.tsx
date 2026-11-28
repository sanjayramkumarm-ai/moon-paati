import Link from "next/link";

export default function StoryPage() {
  return (
    <main className="mp-subpage">
      <p className="mp-eyebrow">THE STORY BEGINS</p>
      <h1>Some things make any place <em>feel like home.</em></h1>
      <p className="mp-intro">
        Beyond the quiet craters and endless stars, Paati has built a kitchen
        unlike any other. When a curious astronaut arrives, a simple visit
        becomes a journey of discovery, friendship and food.
      </p>
      <section className="mp-panel">
        <p className="mp-eyebrow">A HOME BEYOND EARTH</p>
        <h2>A grandmother. An astronaut. One extraordinary journey.</h2>
        <p>Discover the stories, traditions and recipes that bring warmth to the Moon.</p>
      </section>
      <Link className="mp-button" href="/world">Discover the world →</Link>
    </main>
  );
}
