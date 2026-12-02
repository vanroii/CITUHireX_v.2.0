'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Field } from '@/components/ui';
import AuthArt from '@/components/AuthArt';

const PROGRAMS = ['BS Computer Engineering', 'BS Electronics Engineering', 'BS Electrical Engineering', 'BS Mechanical Engineering', 'BS Civil Engineering', 'BS Industrial Engineering', 'BS Chemical Engineering', 'BS Architecture', 'BS Information Technology', 'BS Computer Science'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
const INDUSTRIES = ['Information Technology', 'Engineering & Construction', 'Manufacturing', 'Electronics & Semiconductors', 'Telecommunications', 'Business Process Outsourcing', 'Energy & Utilities', 'Architecture & Design', 'Other'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState('student');
  const [f, setF] = useState({ email: '', password: '', confirm: '', full_name: '', program: '', year_level: '', skills: '', contact_no: '', company_name: '', address: '', contact_person: '', industry: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [top, setTop] = useState('');
  const [done, setDone] = useState(false); // email confirmation required
  const [allowed, setAllowed] = useState(true);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get('role');
    if (r === 'student' || r === 'company') setRole(r);
    supabase().from('system_settings').select('setting_value').eq('setting_key', 'allow_registrations').maybeSingle()
      .then(({ data }) => { if (data && data.setting_value === 'false') setAllowed(false); });
  }, []);

  function validate() {
    const e = {};
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address.';
    if (!f.contact_no.trim()) e.contact_no = 'Contact number is required.';
    if (f.password.length < 8) e.password = 'Password must be at least 8 characters.';
    if (f.confirm !== f.password) e.confirm = 'Passwords do not match.';
    if (role === 'student') {
      if (!f.full_name.trim()) e.full_name = 'Full name is required.';
      if (!f.program) e.program = 'Select your program.';
      if (!f.year_level) e.year_level = 'Select your year level.';
    } else {
      if (!f.company_name.trim()) e.company_name = 'Company name is required.';
      if (!f.address.trim()) e.address = 'Address is required.';
      if (!f.contact_person.trim()) e.contact_person = 'Contact person is required.';
    }
    setErrs(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev) {
    ev.preventDefault();
    setTop('');
    if (!validate()) return;
    setBusy(true);
    const meta = role === 'student'
      ? { role, full_name: f.full_name.trim(), program: f.program, year_level: f.year_level, skills: f.skills.trim(), contact_no: f.contact_no.trim() }
      : { role, company_name: f.company_name.trim(), address: f.address.trim(), contact_person: f.contact_person.trim(), industry: f.industry, contact_no: f.contact_no.trim() };
    const { data, error } = await supabase().auth.signUp({ email: f.email.trim(), password: f.password, options: { data: meta } });
    setBusy(false);
    if (error) {
      setTop(/already registered|already been registered/i.test(error.message) ? 'This email is already registered. Try logging in instead.' : error.message);
      return;
    }
    if (data.session) {
      router.replace(`/${role}/dashboard`);
      router.refresh();
    } else {
      setDone(true);
    }
  }

  if (done) {
    return (
      <div className="auth"><AuthArt />
        <div className="auth-form"><div className="auth-card">
          <h1>Check your email</h1>
          <p className="sub">We sent a confirmation link to <b>{f.email}</b>. Confirm your email, then log in.</p>
          {role === 'company' && <div className="auth-alert" style={{ background: 'rgba(255,255,255,.06)', borderColor: 'var(--line)', color: 'var(--mid)' }}>Your company account stays <b>Pending</b> until an OJT Coordinator verifies it.</div>}
          <Link href="/login" className="btn primary block">Go to log in</Link>
        </div></div>
      </div>
    );
  }

  const cls = (k) => 'input' + (errs[k] ? ' bad' : '');
  const scls = (k) => 'select' + (errs[k] ? ' bad' : '');
  return (
    <div className="auth">
      <AuthArt />
      <div className="auth-form">
        <form className="auth-card wide" onSubmit={submit} noValidate>
          <h1>Create your account</h1>
          <div className="reg-tabs">
            <button type="button" className={role === 'student' ? 'on' : ''} onClick={() => { setRole('student'); setErrs({}); }}>Student</button>
            <button type="button" className={role === 'company' ? 'on' : ''} onClick={() => { setRole('company'); setErrs({}); }}>Company</button>
          </div>

          {!allowed && <div className="auth-alert" role="alert">New registrations are currently disabled. Please contact the OJT office.</div>}
          {top && <div className="auth-alert" role="alert">{top}</div>}
          {role === 'company' && <div className="auth-alert" style={{ background: 'rgba(255,255,255,.06)', borderColor: 'var(--line)', color: 'var(--mid)' }}>New company accounts start as <b>Pending</b>. An OJT Coordinator must verify your company before you can post OJT opportunities.</div>}

          <div className="sec-label">Account</div>
          <div className="form-grid">
            <Field label="Email" error={errs.email}><input className={cls('email')} type="email" autoComplete="email" placeholder={role === 'company' ? 'hr@company.com' : 'name@cit.edu'} value={f.email} onChange={set('email')} /></Field>
            <Field label="Contact number" error={errs.contact_no}><input className={cls('contact_no')} placeholder="09XX XXX XXXX" value={f.contact_no} onChange={set('contact_no')} /></Field>
            <Field label="Password" error={errs.password}><input className={cls('password')} type="password" autoComplete="new-password" placeholder="At least 8 characters" value={f.password} onChange={set('password')} /></Field>
            <Field label="Confirm password" error={errs.confirm}><input className={cls('confirm')} type="password" autoComplete="new-password" placeholder="Re-enter password" value={f.confirm} onChange={set('confirm')} /></Field>
          </div>

          {role === 'student' ? (
            <>
              <div className="sec-label">Student profile</div>
              <div className="form-grid">
                <Field label="Full name" error={errs.full_name} className="full"><input className={cls('full_name')} placeholder="Last name, First name, M.I." value={f.full_name} onChange={set('full_name')} /></Field>
                <Field label="Program" error={errs.program}>
                  <select className={scls('program')} value={f.program} onChange={set('program')}><option value="">Select program</option>{PROGRAMS.map((p) => <option key={p}>{p}</option>)}</select>
                </Field>
                <Field label="Year level" error={errs.year_level}>
                  <select className={scls('year_level')} value={f.year_level} onChange={set('year_level')}><option value="">Select year level</option>{YEARS.map((p) => <option key={p}>{p}</option>)}</select>
                </Field>
                <Field label="Skills" className="full"><input className="input" placeholder="e.g. Web development, Networking, Data entry" value={f.skills} onChange={set('skills')} /></Field>
              </div>
            </>
          ) : (
            <>
              <div className="sec-label">Company profile</div>
              <div className="form-grid">
                <Field label="Company name" error={errs.company_name} className="full"><input className={cls('company_name')} placeholder="Registered company name" value={f.company_name} onChange={set('company_name')} /></Field>
                <Field label="Company address" error={errs.address} className="full"><input className={cls('address')} placeholder="Street, City, Province" value={f.address} onChange={set('address')} /></Field>
                <Field label="Contact person" error={errs.contact_person}><input className={cls('contact_person')} placeholder="Full name" value={f.contact_person} onChange={set('contact_person')} /></Field>
                <Field label="Industry">
                  <select className="select" value={f.industry} onChange={set('industry')}><option value="">Select industry</option>{INDUSTRIES.map((p) => <option key={p}>{p}</option>)}</select>
                </Field>
              </div>
            </>
          )}

          <div className="reg-actions">
            <p className="muted small">Already have an account? <Link href="/login" className="auth-link">Log in</Link></p>
            <div className="reg-btns">
              <Link href="/login" className="btn ghost">Cancel</Link>
              <button className="btn primary" disabled={busy || !allowed}>{busy ? 'Creating account…' : role === 'company' ? 'Submit for verification' : 'Create account'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
