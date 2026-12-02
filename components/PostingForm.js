'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Banner, Card, Field, Modal } from '@/components/ui';

export default function PostingForm({ posting, companyId, verified }) {
  const router = useRouter();
  const [f, setF] = useState({
    title: posting?.title || '', description: posting?.description || '', requirements: posting?.requirements || '',
    work_location: posting?.work_location || '', slots: posting?.slots || 1, deadline: posting?.deadline || '',
  });
  const [errs, setErrs] = useState({});
  const [top, setTop] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function validate(forSubmit) {
    const e = {};
    if (!f.title.trim()) e.title = 'Title is required.';
    if (!f.work_location.trim()) e.work_location = 'Work location is required.';
    if (!(Number(f.slots) >= 1)) e.slots = 'Slots must be at least 1.';
    if (forSubmit) {
      if (!f.description.trim()) e.description = 'Description is required to submit.';
      if (!f.deadline) e.deadline = 'Deadline is required to submit.';
    }
    if (f.deadline && new Date(f.deadline + 'T23:59:59') < new Date()) e.deadline = 'Deadline must be today or later.';
    setErrs(e);
    return Object.keys(e).length === 0;
  }

  async function save(status) {
    setTop('');
    setBusy(true);
    const row = {
      title: f.title.trim(), description: f.description.trim(), requirements: f.requirements.trim(),
      work_location: f.work_location.trim(), slots: Number(f.slots), deadline: f.deadline || null, status,
    };
    const sb = supabase();
    const res = posting
      ? await sb.from('ojt_postings').update(row).eq('id', posting.id)
      : await sb.from('ojt_postings').insert({ ...row, company_id: companyId });
    setBusy(false);
    setConfirm(false);
    if (res.error) return setTop(res.error.message);
    router.replace('/company/postings?saved=' + status);
  }

  const lockedMsg = !verified;
  return (
    <>
      {top && <div style={{ marginBottom: 16 }}><Banner type="error" title="Could not save posting">{top}</Banner></div>}
      {lockedMsg && <div style={{ marginBottom: 16 }}><Banner type="warn" title="Posting is locked">Your company must be <b>Verified</b> by an OJT Coordinator before you can create or submit postings.</Banner></div>}
      <Card>
        <fieldset disabled={lockedMsg} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="form-grid">
            <Field label="Posting title" required error={errs.title} className="full"><input className={'input' + (errs.title ? ' bad' : '')} value={f.title} onChange={set('title')} placeholder="e.g. Software Development Intern" /></Field>
            <Field label="Description" required error={errs.description} className="full"><textarea className={'textarea' + (errs.description ? ' bad' : '')} value={f.description} onChange={set('description')} placeholder="What will the intern do?" /></Field>
            <Field label="Requirements" className="full"><textarea className="textarea" value={f.requirements} onChange={set('requirements')} placeholder="Skills, program, year level, etc." /></Field>
            <Field label="Work location" required error={errs.work_location}><input className={'input' + (errs.work_location ? ' bad' : '')} value={f.work_location} onChange={set('work_location')} placeholder="e.g. Cebu City" /></Field>
            <Field label="Number of slots" required error={errs.slots}><input className={'input' + (errs.slots ? ' bad' : '')} type="number" min="1" value={f.slots} onChange={set('slots')} /></Field>
            <Field label="Application deadline" required error={errs.deadline}><input className={'input' + (errs.deadline ? ' bad' : '')} type="date" value={f.deadline} onChange={set('deadline')} /></Field>
          </div>
        </fieldset>
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <button className="btn ghost" type="button" onClick={() => router.back()}>Cancel</button>
          <button className="btn secondary" type="button" disabled={busy || lockedMsg} onClick={() => validate(false) && save('draft')}>Save as draft</button>
          <button className="btn primary" type="button" disabled={busy || lockedMsg} onClick={() => validate(true) && setConfirm(true)}>Submit for approval</button>
        </div>
      </Card>
      {confirm && (
        <Modal title="Submit for approval?" onClose={() => setConfirm(false)}
          footer={<><button className="btn ghost" onClick={() => setConfirm(false)}>Go back</button><button className="btn primary" disabled={busy} onClick={() => save('pending')}>{busy ? 'Submitting…' : 'Confirm & submit'}</button></>}>
          <p>Your posting <b>{f.title}</b> will be sent to the OJT Coordinator for review. It becomes visible to students only after it is approved, and you can’t edit it while it is pending.</p>
        </Modal>
      )}
    </>
  );
}
