'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth';
import { Avatar, Banner, Card, Chip, Field, PageHeader } from '@/components/ui';
import '../student.css';

const PROGRAMS = ['BS Computer Engineering', 'BS Electronics Engineering', 'BS Electrical Engineering', 'BS Mechanical Engineering', 'BS Civil Engineering', 'BS Industrial Engineering', 'BS Chemical Engineering', 'BS Architecture', 'BS Information Technology', 'BS Computer Science'];
const YEARS = ['3rd Year', '4th Year', '5th Year'];

export default function StudentProfile() {
  const { user, profile, refresh } = useAuth();
  const init = {
    full_name: profile?.full_name || '', program: profile?.program || PROGRAMS[0], year_level: profile?.year_level || YEARS[1],
    skills: profile?.skills || '', contact_no: profile?.contact_no || '', preferred_location: profile?.preferred_location || '',
  };
  const [f, setF] = useState(init);
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    const er = {};
    if (!f.full_name.trim()) er.full_name = 'Full name is required.';
    if (!f.contact_no.trim()) er.contact_no = 'Contact number is required.';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const { error } = await supabase().from('student_profiles').update({
      full_name: f.full_name.trim(), program: f.program, year_level: f.year_level, skills: f.skills.trim(),
      contact_no: f.contact_no.trim(), preferred_location: f.preferred_location.trim(), updated_at: new Date().toISOString(),
    }).eq('user_id', user.id);
    setBusy(false);
    if (error) setMsg({ type: 'error', text: error.message });
    else { setMsg({ type: 'success', text: 'Profile updated successfully.' }); refresh(); }
  }

  return (
    <>
      <PageHeader title="My Profile" subtitle="Create and update your student profile (FR-02)." />
      <form onSubmit={save} noValidate>
        <div className="st-prof">
          <Card className="st-prof-id">
            <Avatar name={f.full_name || profile?.full_name} size={96} />
            <div className="nm">{profile?.full_name || f.full_name || 'Student'}</div>
            <div className="rl">Student</div>
            <Chip color={user?.is_active === false ? 'gray' : 'green'}>Account: {user?.is_active === false ? 'Inactive' : 'Active'}</Chip>
          </Card>
          <Card>
            <h3 className="st-h">Profile information</h3>
            {msg && <div style={{ marginBottom: 16 }}><Banner type={msg.type} title={msg.type === 'success' ? 'Saved' : 'Could not save'}>{msg.text}</Banner></div>}
            <div className="form-grid">
              <Field label="Full name" required error={errs.full_name}><input className={'input' + (errs.full_name ? ' bad' : '')} value={f.full_name} onChange={set('full_name')} placeholder="Last name, First name, M.I." /></Field>
              <Field label="Email (login)"><input className="input" value={user.email} disabled /></Field>
              <Field label="Program"><select className="select" value={f.program} onChange={set('program')}>{[...new Set([f.program, ...PROGRAMS])].map((p) => <option key={p}>{p}</option>)}</select></Field>
              <Field label="Year level"><select className="select" value={f.year_level} onChange={set('year_level')}>{[...new Set([f.year_level, ...YEARS])].map((p) => <option key={p}>{p}</option>)}</select></Field>
              <Field label="Contact number" required error={errs.contact_no}><input className={'input' + (errs.contact_no ? ' bad' : '')} value={f.contact_no} onChange={set('contact_no')} placeholder="09XX XXX XXXX" /></Field>
              <Field label="Preferred work location"><input className="input" value={f.preferred_location} onChange={set('preferred_location')} placeholder="City / Municipality" /></Field>
              <Field label="Skills" className="full"><input className="input" value={f.skills} onChange={set('skills')} placeholder="e.g. Web development, Networking, Data entry" /></Field>
            </div>
            <div className="st-foot">
              <button type="button" className="btn secondary" onClick={() => { setF(init); setErrs({}); setMsg(null); }}>Cancel</button>
              <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            </div>
          </Card>
        </div>
      </form>
    </>
  );
}
