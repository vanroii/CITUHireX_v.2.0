'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Field, Icon } from '@/components/ui';
import AuthArt from '@/components/AuthArt';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [error, setError] = useState(null); // {type:'invalid'|'inactive'|'other', text}
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const [info, setInfo] = useState('');

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    setError(null);
    setInfo('');
    if (!email.trim() || !password) return;
    setBusy(true);
    const sb = supabase();
    const { data, error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setBusy(false);
      const invalid = /invalid login|credentials/i.test(err.message);
      setError({ type: invalid ? 'invalid' : 'other', text: invalid ? '' : err.message });
      return;
    }
    const { data: u } = await sb.from('users').select('role, account_status').eq('id', data.user.id).maybeSingle();
    if (!u || u.account_status !== 'active') {
      await sb.auth.signOut();
      setBusy(false);
      setError({ type: 'inactive' });
      return;
    }
    router.replace(`/${u.role}/dashboard`);
    router.refresh();
  }

  const bad = touched && (!email.trim() || !password);
  return (
    <div className="auth">
      <AuthArt />
      <div className="auth-form">
        <form className="auth-card" onSubmit={submit} noValidate>
          <div className="brand auth-d"><img src="/citu-seal.png" alt="CIT-U seal" className="brand-mark" />CITUHireX</div>
          <div className="auth-m" style={{ marginBottom: 14 }}>
            <div className="muted small">Access</div>
            <div style={{ fontSize: 26, fontWeight: 700 }}>Login</div>
          </div>
          <h1><span className="auth-d">Log in</span><span className="auth-m">Welcome back</span></h1>
          <p className="sub"><span className="auth-d">Access your CITUHireX account</span><span className="auth-m">Sign in to your OJT placement account.</span></p>

          {error?.type === 'invalid' && <div className="auth-alert" role="alert">Invalid email or password. Please try again.</div>}
          {error?.type === 'inactive' && <div className="auth-alert" role="alert">Your account is inactive. Please contact the system administrator.</div>}
          {error?.type === 'other' && <div className="auth-alert" role="alert">{error.text}</div>}
          {info && <div className="auth-alert" style={{ background: 'rgba(255,255,255,.06)', borderColor: 'var(--line)', color: 'var(--mid)' }}>{info}</div>}

          <Field label="Email address" error={touched && !email.trim() ? 'Email is required.' : ''}>
            <input className={'input' + (touched && !email.trim() ? ' bad' : '')} type="email" autoComplete="email" placeholder="name@cit.edu" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" error={touched && !password ? 'Password is required.' : ''}>
            <div className="pw-wrap">
              <input className={'input' + (touched && !password ? ' bad' : '')} type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="********" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                <Icon name={showPw ? 'eyeOff' : 'eye'} size={16} />
              </button>
            </div>
          </Field>
          <div className="auth-row">
            <label className="auth-chk">
              <input type="checkbox" checked={keepSignedIn} onChange={(e) => setKeepSignedIn(e.target.checked)} />
              Keep me signed in
            </label>
            <button type="button" className="auth-forgot" onClick={() => setInfo('To reset your password, please contact the OJT office or the system administrator.')}>Forgot password?</button>
          </div>
          {error?.type === 'invalid' && !bad && <div className="auth-note">Check your email and password.</div>}
          <button className="btn primary block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>

          <hr className="auth-sep auth-d" />
          <p className="muted small" style={{ margin: '18px 0 10px', fontSize: 13 }}>New to CITUHireX?</p>
          <div className="auth-two">
            <Link href="/register?role=student" className="btn ghost">Register as Student</Link>
            <Link href="/register?role=company" className="btn ghost">Register as Company</Link>
          </div>
          <p className="muted small auth-m" style={{ marginTop: 16 }}>Your dashboard is based on your account role.</p>
        </form>
      </div>
      <div className="auth-m row between" style={{ padding: '16px 16px 20px', background: 'rgba(0,0,0,.35)', fontSize: 13 }}><span>Help</span><span>Privacy</span></div>
    </div>
  );
}
