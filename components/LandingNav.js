import Link from 'next/link';
import './LandingNav.css';

/** Independent navigation bar for the public landing page. */
export default function LandingNav() {
  return (
    <nav className="lp-nav">
      <div className="lp-nav-inner">
        <Link href="/" className="lp-logo">
          <img src="/citu-seal.png" alt="CIT-U seal" />
          CITUHireX
        </Link>
        <div className="lp-links">
          <a href="#how-it-works">For Students</a>
          <a href="#roles">For Companies</a>
          <a href="#verification">Coordinators</a>
          <a href="#faq">About</a>
        </div>
        <div className="lp-actions">
          <Link href="/login" className="login">Log In</Link>
          <Link href="/register" className="lp-btn gold sm">Get Started</Link>
        </div>
      </div>
    </nav>
  );
}
