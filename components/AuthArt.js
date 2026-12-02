import Link from 'next/link';

// Top navigation bar shown on the auth screens (Figma A-01..A-04)
export default function AuthArt() {
  return (
    <div className="auth-nav">
      <Link href="/" className="brand"><img src="/citu-seal.png" alt="CIT-U seal" className="brand-mark" />CITUHireX</Link>
      <div className="links"><Link href="/login">Log in</Link><Link href="/register">Register</Link></div>
    </div>
  );
}
