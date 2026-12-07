import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import AuthLinks from "../components/AuthLinks";

export const metadata: Metadata = {
  title: "MOON PAATI | A Taste of Home, Beyond Earth",
  description: "Explore the Moon, meet Paati and discover a world where Indian food meets lunar adventure."
};

function Header() {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="brand-mark">☾</span>
        MOON PAATI
      </Link>
      <nav className="nav-links" aria-label="Main navigation">
        <Link href="/story">Our Story</Link>
        <Link href="/world">The World</Link>
        <Link href="/how-to-play">How to Play</Link>
        <Link href="/features">Features</Link>
        <Link href="/dashboard">Dashboard</Link>
        <AuthLinks />
        <Link href="/play" className="nav-cta"><span aria-hidden="true">▶</span> PLAY NOW</Link>
      </nav>
    </header>
  );
}

export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body>
        <Header />
        <div className="site-main">{children}</div>
        <footer className="site-footer">
          <span className="brand">☾ MOON PAATI</span>
          <span>A little piece of home, beyond Earth.</span>
          <span>© {new Date().getFullYear()} MOON PAATI</span>
        </footer>
      </body>
    </html>
  );
}


