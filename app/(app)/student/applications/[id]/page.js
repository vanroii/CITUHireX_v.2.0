'use client';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Banner, Card, Icon, PageHeader, StatusChip } from '@/components/ui';
import { fmtDateTime } from '@/lib/format';
import { openDocument } from '@/lib/storage';

export default function ApplicationDetails() {
  const { id } = useParams();
  const sp = useSearchParams();
  const state = useData(async () => {
    const sb = supabase();
    const a = ok(await sb.from('applications').select('*,ojt_postings(id,title,work_location,company_id,company_profiles(company_name)),application_documents(student_documents(id,file_name,document_type,storage_path))').eq('id', id).maybeSingle());
    return a;
  }, [id]);

  return (
    <Async state={state}>{(a) => {
      if (!a) return <Banner type="error" title="Application not found" />;
      const p = a.ojt_postings;
      const reviewed = ['under_review', 'accepted', 'rejected'].includes(a.status);
      const decided = ['accepted', 'rejected'].includes(a.status);
      const docs = (a.application_documents || []).map((x) => x.student_documents).filter(Boolean);
      return (
        <>
          <PageHeader crumbs={[{ label: 'My Applications', href: '/student/applications' }, { label: p?.title }]} title={p?.title} subtitle={p?.company_profiles?.company_name}
            actions={<><StatusChip status={a.status} /><Link className="btn ghost sm" href={`/messages?to=${p?.company_id}&subject=${encodeURIComponent('Application: ' + p?.title)}`}><Icon name="mail" size={15} /> Message company</Link></>} />
          <div className="col" style={{ gap: 16 }}>
            {sp.get('submitted') && <Banner type="success" title="Application submitted">The company has been notified. You'll get a notification whenever the status changes.</Banner>}
            <div className="split">
              <div className="col">
                <Card>
                  <h3 style={{ marginBottom: 14 }}>Status timeline</h3>
                  <div className="timeline">
                    <div className="tl done"><div className="dot" /><b>Submitted</b><span>{fmtDateTime(a.submitted_at)}</span></div>
                    <div className={'tl ' + (reviewed ? 'done' : 'cur')}><div className="dot" /><b>Under Review</b><span>{reviewed ? 'The company is reviewing your application' : 'Waiting for the company'}</span></div>
                    <div className={'tl ' + (a.status === 'accepted' ? 'done' : a.status === 'rejected' ? 'bad' : '')}><div className="dot" />
                      <b>{a.status === 'accepted' ? 'Accepted' : a.status === 'rejected' ? 'Rejected' : 'Decision'}</b>
                      <span>{decided ? fmtDateTime(a.updated_at) : 'Pending decision'}</span></div>
                  </div>
                </Card>
                <Card>
                  <h3 style={{ marginBottom: 8 }}>Company remarks</h3>
                  {a.remarks ? <p className="pre">{a.remarks}</p> : <p className="muted">No remarks from the company yet.</p>}
                </Card>
              </div>
              <div className="col">
                <Card>
                  <h3 style={{ marginBottom: 12 }}>Attached documents</h3>
                  {docs.length === 0 ? <p className="muted">No documents attached.</p> : docs.map((d) => (
                    <div key={d.id} className="row" style={{ marginBottom: 10 }}>
                      <Icon name="file" color="var(--maroon)" /><div className="grow bold" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.file_name}</div>
                      <button className="btn sm ghost" onClick={() => openDocument(d.storage_path)}>View</button>
                    </div>
                  ))}
                </Card>
                <Card>
                  <h3 style={{ marginBottom: 12 }}>Posting</h3>
                  <dl className="kv" style={{ gridTemplateColumns: '90px 1fr' }}><dt>Location</dt><dd>{p?.work_location}</dd></dl>
                  <Link className="btn ghost sm mt12" href={`/student/postings/${p?.id}`}>View posting</Link>
                </Card>
              </div>
            </div>
          </div>
        </>
      );
    }}</Async>
  );
}
