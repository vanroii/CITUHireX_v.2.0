'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Banner, Card, Chip, Empty, Icon, PageHeader } from '@/components/ui';
import { fmtDate, isPast } from '@/lib/format';

const TYPES = { resume: 'Resume', referral_letter: 'Referral Letter', other: 'Other' };

export default function ApplyPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [sel, setSel] = useState(null);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  const state = useData(async () => {
    const sb = supabase();
    const [p, d, a] = await Promise.all([
      sb.from('ojt_postings').select('*,company_profiles(company_name)').eq('id', id).maybeSingle(),
      sb.from('student_documents').select('*').eq('student_id', user.id).order('uploaded_at', { ascending: false }),
      sb.from('applications').select('id').eq('posting_id', id).eq('student_id', user.id).maybeSingle(),
    ]);
    const docs = ok(d);
    setSel((cur) => cur || new Set(docs.filter((x) => x.document_type === 'resume').slice(0, 1).map((x) => x.id)));
    return { p: ok(p), docs, app: ok(a) };
  }, [id]);

  function toggle(did) {
    const n = new Set(sel);
    n.has(did) ? n.delete(did) : n.add(did);
    setSel(n);
  }

  async function submit(p, docs, app) {
    const errs = [];
    if (app) errs.push({ title: 'Duplicate application (BR-04)', text: 'You have already submitted an application to this posting. Only one application per posting is allowed.' });
    if (!p.is_active || isPast(p.deadline)) errs.push({ title: 'Posting closed (BR-06)', text: 'This posting is closed or its deadline has passed. Applications are no longer accepted.' });
    if (!docs.some((d) => sel.has(d.id) && d.document_type === 'resume')) errs.push({ title: 'Required document missing', text: 'Attach your Resume before submitting. Upload one from My Documents if you have none.' });
    setErrors(errs);
    if (errs.length) return;
    setBusy(true);
    const { data, error } = await supabase().rpc('submit_application', { p_posting_id: id, p_document_ids: [...sel] });
    setBusy(false);
    if (error) return setErrors([{ title: 'Application not submitted', text: error.message }]);
    router.replace(`/student/applications/${data}?submitted=1`);
  }

  return (
    <Async state={state}>{({ p, docs, app }) => {
      if (!p) return <Banner type="error" title="Posting not found" />;
      return (
        <>
          <PageHeader crumbs={[{ label: 'Browse Postings', href: '/student/postings' }, { label: p.title, href: `/student/postings/${p.id}` }, { label: 'Apply' }]} title="Submit application" subtitle={`${p.title} · ${p.company_profiles?.company_name}`} />
          <div className="col" style={{ gap: 16, maxWidth: 780 }}>
            {errors.map((e, i) => <Banner key={i} type="error" title={e.title}>{e.text}</Banner>)}
            <Card>
              <h3 style={{ marginBottom: 4 }}>Posting summary</h3>
              <div className="meta" style={{ marginTop: 8 }}>
                <span><Icon name="pin" size={14} />{p.work_location}</span>
                <span><Icon name="users" size={14} />{p.slots} slot{p.slots > 1 ? 's' : ''}</span>
                <span><Icon name="calendar" size={14} />Deadline: {p.deadline ? fmtDate(p.deadline) : 'None'}</span>
              </div>
            </Card>
            <Card>
              <div className="card-head"><h3>Attach documents</h3><Link href="/student/documents" className="small bold" style={{ color: 'var(--maroon)' }}>Manage documents</Link></div>
              <p className="muted small" style={{ marginBottom: 12 }}>A resume is required. Referral letters are optional.</p>
              {docs.length === 0 ? <Empty icon="folder" title="No documents uploaded" action={<Link href="/student/documents" className="btn primary sm">Upload a resume</Link>} /> :
                docs.map((d) => (
                  <label key={d.id} className="check" style={{ cursor: 'pointer' }}>
                    <input type="checkbox" checked={!!sel?.has(d.id)} onChange={() => toggle(d.id)} />
                    <div className="grow"><div className="bold">{d.file_name}</div></div>
                    <Chip color={d.document_type === 'resume' ? 'maroon' : 'gray'}>{TYPES[d.document_type]}</Chip>
                  </label>
                ))}
            </Card>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Link href={`/student/postings/${p.id}`} className="btn ghost">Cancel</Link>
              <button className="btn primary" disabled={busy} onClick={() => submit(p, docs, app)}>{busy ? 'Submitting…' : 'Submit application'}</button>
            </div>
          </div>
        </>
      );
    }}</Async>
  );
}
