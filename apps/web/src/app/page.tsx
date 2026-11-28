import Link from "next/link";

const experiences = [
  {
    number: "01",
    title: "Explore",
    description: "Walk through the lunar settlement, discover hidden corners and find your way around Paati's world.",
    icon: "☾",
  },
  {
    number: "02",
    title: "Gather",
    description: "Collect fresh ingredients, discover useful supplies and prepare for the next recipe.",
    icon: "✳",
  },
  {
    number: "03",
    title: "Cook",
    description: "Follow Paati's recipes, prepare familiar flavours and bring a little home to the Moon.",
    icon: "✧",
  },
];

export default function HomePage() {
  return (
    <div className="mp-home" id="home">
      <section className="mp-hero">
        <div className="mp-hero-copy">
          <p className="eyebrow">AN ADVENTURE 384,400 KM FROM HOME</p>

          <h1>
            A little taste
            <br />
            of <em>home.</em>
            <br />
            <span>On the Moon.</span>
          </h1>

          <p className="mp-hero-description">
            A grandmother. An astronaut. One extraordinary kitchen.
            Discover a lunar adventure where food, friendship and
            exploration come together.
          </p>

          <div className="mp-hero-actions">
            <Link href="/play" className="button-primary">
              ▶ Play the adventure <span>↗</span>
            </Link>
            <Link href="/story" className="button-secondary">
              Discover our story
            </Link>
          </div>

          <div className="mp-hero-caption">
            <span className="mp-caption-dot" />
            A NEW KIND OF HOME
          </div>
        </div>

        <div className="mp-hero-art" aria-label="Moon-inspired artwork">
          <div className="mp-orbit mp-orbit-one" />
          <div className="mp-orbit mp-orbit-two" />
          <div className="mp-moon">
            <div className="mp-moon-crater mp-crater-one" />
            <div className="mp-moon-crater mp-crater-two" />
            <div className="mp-moon-crater mp-crater-three" />
          </div>
          <div className="mp-art-label mp-art-label-left">
            <span>01 / 05</span>
            THE LUNAR SETTLEMENT
          </div>
          <div className="mp-art-label mp-art-label-right">
            <span>384,400 KM</span>
            FROM HOME
          </div>
          <div className="mp-art-bottom">SCROLL TO EXPLORE ↓</div>
        </div>
      </section>

      <section className="mp-introduction" id="story">
        <div>
          <p className="eyebrow">A HOME BEYOND EARTH</p>
          <h2>Some things make any place <em>feel like home.</em></h2>
        </div>
        <div className="mp-intro-copy">
          <p>
            Beyond the quiet craters and endless stars, Paati has built
            a kitchen unlike any other. What begins as a visit becomes
            a journey filled with discovery, friendship and food.
          </p>
          <Link href="/story" className="mp-text-link">
            Meet Paati <span>→</span>
          </Link>
        </div>
      </section>

      <section className="mp-experiences" id="missions">
        <div className="mp-section-heading">
          <div>
            <p className="eyebrow">YOUR JOURNEY, YOUR PACE</p>
            <h2>More than a destination.<br /><em>A world to discover.</em></h2>
          </div>
          <Link href="/how-to-play" className="mp-text-link">
            How to play <span>↗</span>
          </Link>
        </div>

        <div className="mp-experience-grid">
          {experiences.map((item) => (
            <article className="mp-experience-card" key={item.number}>
              <div className="mp-card-top">
                <span>{item.number}</span>
                <span className="mp-card-icon">{item.icon}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mp-feature-strip" id="features">
        <p className="eyebrow">THE MOON IS WAITING</p>
        <h2>Ready to make<br /><em>something special?</em></h2>
        <p>Pack your curiosity. Paati is waiting.</p>
        <Link href="/play" className="button-primary">
          ▶ PLAY NOW <span>↗</span>
        </Link>
      </section>

      <section className="mp-community" id="community">
        <p className="eyebrow">STAY IN OUR ORBIT</p>
        <h2>Every journey is better when shared.</h2>
        <p>Follow the journey as the world of MOON PAATI grows.</p>
      </section>
    </div>
  );
}

