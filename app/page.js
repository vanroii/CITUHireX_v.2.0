import Link from 'next/link';
import './landing.css';
import { Icon } from '@/components/ui';
import Faq from '@/components/Faq';
import LandingNav from '@/components/LandingNav';

export const metadata = {
  title: 'CITUHireX – Where CIT-U students find their OJT. Verified.',
  description: 'CITUHireX connects Cebu Institute of Technology - University college students with verified partner companies for on-the-job training.',
};

const STEPS = [
  ['user', '01', 'Build your profile', 'Create your student profile and upload your resume and referral letter once, then reuse them on every application.'],
  ['search', '02', 'Find verified postings', 'Search approved OJT postings and filter by location. Only postings that passed coordinator approval are shown.'],
  ['bell', '03', 'Apply and track', 'Submit one application per posting with your documents and follow the status from Submitted to Accepted.'],
];
const ROLES = [
  ['user', 'Students', ['Create and manage your profile', 'Upload resume and documents', 'Search and filter by location', 'Track every application']],
  ['building', 'Companies', ['Register and get verified', 'Create and submit postings', 'Review applicants', 'Update application status']],
  ['badge', 'OJT Coordinators', ['Verify companies', 'Approve or decline postings', 'Monitor records', 'View analytics and reports']],
  ['sun', 'Administrators', ['Manage user accounts', 'Configure the platform', 'Monitor system activity', 'Control role-based access']],
];
const POSTS = [
  ['AT', 'Web Developer Intern', 'Acme Tech Inc.', 'Cebu City', 3, 'Dec 15'],
  ['NW', 'IT Support Intern', 'Northwind Corp.', 'Mandaue City', 2, 'Dec 20'],
  ['GS', 'QA Tester Intern', 'Globex Systems', 'Lapu-Lapu City', 4, 'Jan 05'],
];
const FLOW = [
  ['building', '01', 'Company registers', 'Submits company details for review.'],
  ['badge', '02', 'Coordinator verifies', 'Verifies or rejects the registration.'],
  ['file', '03', 'Posting approved', 'Verified companies submit postings for approval.'],
  ['user', '04', 'Students apply', 'Approved, active postings open for applications.'],
];

function Logo() {
  return <Link href="/" className="lp-logo"><img src="/citu-seal.png" alt="CIT-U seal" />CITUHireX</Link>;
}

export default function Landing() {
  return (
    <div className="lp">
      <header className="lp-hero">
        <img src="/citu-seal.png" alt="" aria-hidden="true" className="lp-hero-watermark" />
        <LandingNav />
        <div className="lp-hero-body">
          <h1>Where CIT-U students find their OJT. Verified.</h1>
          <p className="lead">CITUHireX connects Cebu Institute of Technology - University college students with partner companies.</p>
          <div className="lp-hero-btns">
            <Link href="/register?role=student" className="lp-btn gold">I&apos;m a Student</Link>
            <Link href="/register?role=company" className="lp-btn ghost">I&apos;m a Partner Company</Link>
          </div>
        </div>
      </header>

      <section id="how-it-works" className="lp-sec cream">
        <div className="lp-wrap">
          <div className="lp-head">
            <div className="lp-eyebrow">How it works</div>
            <h2>From profile to placement in three steps</h2>
            <p>One platform for profiles, documents, applications and status tracking, so nothing gets lost between students, companies and coordinators.</p>
          </div>
          <div className="lp-grid lp-g3">
            {STEPS.map(([ic, n, t, d]) => (
              <div key={n} className="lp-card">
                <div className="lp-step-top"><div className="lp-ico"><Icon name={ic} size={22} /></div><span className="lp-num">{n}</span></div>
                <h3>{t}</h3><p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="roles" className="lp-sec">
        <div className="lp-wrap">
          <div className="lp-head">
            <div className="lp-eyebrow">Built for every role</div>
            <h2>One platform, four roles</h2>
          </div>
          <div className="lp-grid lp-g4">
            {ROLES.map(([ic, t, items]) => (
              <div key={t} className="lp-card lp-role">
                <div className="lp-ico"><Icon name={ic} size={22} /></div>
                <h3>{t}</h3>
                <ul>{items.map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="postings" className="lp-sec cream">
        <div className="lp-wrap">
          <div className="lp-head">
            <div className="lp-eyebrow">Open opportunities</div>
            <h2>Featured OJT postings</h2>
            <p>Every posting is submitted by a verified company and approved by an OJT Coordinator before students can see it.</p>
          </div>
          <div className="lp-grid lp-g3">
            {POSTS.map(([ab, t, co, loc, slots, dl]) => (
              <div key={t} className="lp-card lp-post">
                <div className="lp-post-top"><div className="lp-av">{ab}</div><div><h3>{t}</h3><div className="co">{co}</div></div></div>
                <div className="lp-loc"><Icon name="pin" size={16} />{loc}</div>
                <div className="lp-chips"><span className="lp-chip ok">Approved</span><span className="lp-chip">Slots: {slots}</span><span className="lp-chip">Deadline: {dl}</span></div>
                <Link href="/login" className="lp-btn outline">View details</Link>
              </div>
            ))}
          </div>
          <div className="lp-center"><Link href="/login" className="lp-btn maroon">Browse all postings</Link></div>
        </div>
      </section>

      <section id="verification" className="lp-sec dark">
        <div className="lp-wrap">
          <div className="lp-head">
            <div className="lp-eyebrow">Verified, every step</div>
            <h2>Trust built into the process</h2>
            <p>Companies and postings go through coordinator review before any student applies.</p>
          </div>
          <div className="lp-grid lp-g4 align-start">
            {FLOW.map(([ic, n, t, d]) => (
              <div key={n} className="lp-trust">
                <div className="lp-step-top"><div className="lp-ico"><Icon name={ic} size={22} /></div><span className="lp-num">{n}</span></div>
                <h3>{t}</h3><p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="lp-sec cream">
        <div className="lp-wrap">
          <div className="lp-head"><div className="lp-eyebrow">FAQ</div><h2>Frequently asked questions</h2></div>
          <Faq />
        </div>
      </section>

      <section className="lp-cta">
        <h2>Ready to start your OJT journey?</h2>
        <p>Create your account and connect with verified partner companies today.</p>
        <div className="lp-hero-btns">
          <Link href="/register?role=student" className="lp-btn gold">I&apos;m a Student</Link>
          <Link href="/register?role=company" className="lp-btn ghost">I&apos;m a Partner Company</Link>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <div className="lp-foot-top">
            <div className="brand"><Logo /><p>The centralized OJT platform of the Cebu Institute of Technology - University college students.</p></div>
            <div><h4>Platform</h4><ul>
              <li><a href="#how-it-works">For Students</a></li><li><a href="#roles">For Companies</a></li><li><a href="#verification">Coordinators</a></li><li><a href="#roles">Administrators</a></li></ul></div>
            <div><h4>Account</h4><ul>
              <li><Link href="/login">Log In</Link></li><li><Link href="/register?role=student">Register as Student</Link></li><li><Link href="/register?role=company">Register as Company</Link></li></ul></div>
            <div><h4>Support</h4><ul>
              <li><a href="#faq">About</a></li><li><a href="mailto:ojt.office@cit.edu">Contact</a></li><li><a href="#faq">Privacy</a></li></ul></div>
          </div>
          <hr />
          <small>© 2026 CITUHireX. All rights reserved.</small>
        </div>
      </footer>
    </div>
  );
}
