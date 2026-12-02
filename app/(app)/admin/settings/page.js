'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { getSettings } from '@/lib/storage';
import { Async, Banner, Card, Field, PageHeader } from '@/components/ui';

export default function SystemSettings() {
  const state = useData(getSettings, []);
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (state.data && !f) setF({ ...state.data, allowed_file_types: state.data.allowed_file_types.join(',') }); }, [state.data]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    if (!f.platform_name.trim()) return setMsg({ type: 'error', text: 'Platform name is required.' });
    if (!(Number(f.max_upload_mb) > 0) || !(Number(f.session_timeout) > 0)) return setMsg({ type: 'error', text: 'Upload size and session timeout must be positive numbers.' });
    setBusy(true);
    const rows = [
      ['platform_name', f.platform_name.trim()], ['support_email', f.support_email.trim()], ['allow_registrations', String(!!f.allow_registrations)],
      ['session_timeout', String(f.session_timeout)], ['max_upload_mb', String(f.max_upload_mb)],
      ['allowed_file_types', f.allowed_file_types.split(',').map((x) => x.trim().toLowerCase().replace('.', '')).filter(Boolean).join(',')],
    ].map(([setting_key, setting_value]) => ({ setting_key, setting_value, updated_at: new Date().toISOString() }));
    const { error } = await supabase().from('system_settings').upsert(rows);
    setBusy(false);
    setMsg(error ? { type: 'error', text: error.message } : { type: 'success', text: 'Settings saved.' });
  }

  return (
    <>
      <PageHeader title="System Settings" subtitle="Platform-wide configuration." />
      <Async state={state}>{() => f && (
        <form onSubmit={save} noValidate><Card>
          {msg && <div style={{ marginBottom: 16 }}><Banner type={msg.type}>{msg.text}</Banner></div>}
          <div className="form-grid">
            <Field label="Platform name" required><input className="input" value={f.platform_name} onChange={set('platform_name')} /></Field>
            <Field label="Support email"><input className="input" type="email" value={f.support_email} onChange={set('support_email')} /></Field>
            <Field label="Session timeout (minutes)"><input className="input" type="number" min="1" value={f.session_timeout} onChange={set('session_timeout')} /></Field>
            <Field label="Max upload size (MB)"><input className="input" type="number" min="1" value={f.max_upload_mb} onChange={set('max_upload_mb')} /></Field>
            <Field label="Allowed file types" hint="Comma-separated, e.g. pdf,doc,docx" className="full"><input className="input" value={f.allowed_file_types} onChange={set('allowed_file_types')} /></Field>
            <div className="full"><label className="check" style={{ cursor: 'pointer' }}><input type="checkbox" checked={!!f.allow_registrations} onChange={set('allow_registrations')} /><div><div className="bold">Allow new registrations</div><div className="small muted">When off, students and companies cannot create accounts.</div></div></label></div>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>
        </Card></form>
      )}</Async>
    </>
  );
}
