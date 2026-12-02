'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Avatar, Banner, Card, Field, Icon, PageHeader, StatusChip } from '@/components/ui';
import { fmtDateTime } from '@/lib/format';
import { openDocument } from '@/lib/storage';

const OPTS = [['under_review', 'Under Review'], ['accepted', 'Accepted'], ['rejected', 'Rejected']];

export default function ReviewApplication() {
  const { id } = useParams();
  const [status, setStatus] = useState(null);
  const [remarks, setRemarks] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const state = useData(async () => ok(await supabase().from('applications')
    .select('*,student_profiles(*),ojt_postings(title,company_id),application_documents(student_documents(id,file_name,document_type,storage_path))').eq('id', id).maybeSingle()), [id]);

  async function save(a) {
    const st = status ?? a.status, rm = remarks ?? a.remarks ?? '';
    setMsg(null);
    if (st === 'rejected' && !rm.trim()) return setMsg({ type: 'error', text: 'Please add remarks explaining the rejection.' });
    setBusy(true);
    const { error } = await supabase().from('applications').update({ status: st, remarks: rm.trim() || null }).eq('id', id);
    setBusy(false);
    if (error) return setMsg({ type: 'error', text: error.message });
    setMsg({ type: 'success', text: 'Application updated. The student has been notified.' });
    state.reload();
  }

  return (
    <Async state={state}>{(a) => {
      if (!a) return <Banner type="error" title="Application not found" />;
      const s = a.student_profiles || {};
      const docs = (a.application_documents || []).map((x) => x.student_documents).filter(Boolean);
      const cur = status ?? a.status;
      return (
        <>
          <PageHeader crumbs={[{ label: 'Applications', href: '/company/applications' }, { label: s.full_name }]} title="Review application" subtitle={`${s.full_name} · ${a.ojt_postings?.title}`}
            actions={<><StatusChip status={a.status} /><Link className="btn ghost sm" href={`/messages?to=${a.student_id}&subject=${encodeURIComponent('Your application: ' + a.ojt_postings?.title)}`}><Icon name="mail" size={15} /> Message student</Link></>} />
          <div className="split">
            <div className="col">
              <Card>
                <div className="row" style={{ marginBottom: 14 }}><Avatar name={s.full_name} size={48} /><div><h3>{s.full_name}</h3><div className="muted">{s.program} · {s.year_level}</div></div></div>
                <dl className="kv">
                  <dt>Contact number</dt><dd>{s.contact_no || '—'}</dd>
                  <dt>Preferred location</dt><dd>{s.preferred_location || '—'}</dd>
                  <dt>Skills</dt><dd>{s.skills || '—'}</dd>
                  <dt>Applied</dt><dd>{fmtDateTime(a.submitted_at)}</dd>
                </dl>
              </Card>
              <Card>
                <h3 style={{ marginBottom: 12 }}>Submitted documents</h3>
                {docs.length === 0 ? <p className="muted">No documents attached.</p> : docs.map((d) => (
                  <div key={d.id} className="row" style={{ marginBottom: 10 }}><Icon name="file" color="var(--maroon)" /><div className="grow"><div className="bold">{d.file_name}</div><div className="small muted">{d.document_type.replace('_', ' ')}</div></div>
                    <button className="btn sm ghost" onClick={() => openDocument(d.storage_path)}><Icon name="eye" size={15} /> View</button></div>
                ))}
              </Card>
            </div>
            <Card>
              <h3 style={{ marginBottom: 12 }}>Your decision</h3>
              {msg && <div style={{ marginBottom: 14 }}><Banner type={msg.type}>{msg.text}</Banner></div>}
              <Field label="Application status">
                <div className="radio-row" style={{ flexDirection: 'column' }}>
                  {OPTS.map(([k, l]) => <label key={k} className={'radio' + (cur === k ? ' on' : '')}><input type="radio" name="st" checked={cur === k} onChange={() => setStatus(k)} />{l}</label>)}
                </div>
              </Field>
              <Field label="Remarks" hint="Visible to the student. Required when rejecting.">
                <textarea className="textarea" value={remarks ?? a.remarks ?? ''} onChange={(e) => setRemarks(e.target.value)} />
              </Field>
              <button className="btn primary block" disabled={busy} onClick={() => save(a)}>{busy ? 'Saving…' : 'Save decision'}</button>
            </Card>
          </div>
        </>
      );
    }}</Async>
  );
}
