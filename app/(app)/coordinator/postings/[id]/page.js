'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Banner, Card, Field, PageHeader, StatusChip } from '@/components/ui';
import { fmtDate, fmtDateTime } from '@/lib/format';

export default function ReviewPosting() {
  const { id } = useParams();
  const [remarks, setRemarks] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const state = useData(async () => {
    const sb = supabase();
    const [p, d] = await Promise.all([
      sb.from('ojt_postings').select('*,company_profiles(company_name,verification_status,address)').eq('id', id).maybeSingle(),
      sb.from('approval_decisions').select('*').eq('target_type', 'posting').eq('target_id', id).order('decided_at', { ascending: false }),
    ]);
    return { p: ok(p), d: ok(d) };
  }, [id]);

  async function decide(decision) {
    setMsg(null);
    if (decision === 'declined' && !remarks.trim()) return setMsg({ type: 'error', text: 'Remarks are required when declining a posting.' });
    setBusy(true);
    const { error } = await supabase().rpc('decide_posting', { p_posting: id, p_decision: decision, p_remarks: remarks });
    setBusy(false);
    if (error) return setMsg({ type: 'error', text: error.message });
    setMsg({ type: 'success', text: decision === 'approved' ? 'Posting approved and now visible to students.' : 'Posting declined. The company has been notified.' });
    setRemarks('');
    state.reload();
  }

  return (
    <Async state={state}>{({ p, d }) => {
      if (!p) return <Banner type="error" title="Posting not found" />;
      const pending = p.status === 'pending';
      return (
        <>
          <PageHeader crumbs={[{ label: 'Posting Approval', href: '/coordinator/postings' }, { label: p.title }]} title={p.title} subtitle={p.company_profiles?.company_name} actions={<StatusChip status={p.status} />} />
          <div className="split">
            <div className="col">
              <Card>
                <h3 style={{ marginBottom: 8 }}>Description</h3><p className="pre muted">{p.description || '—'}</p>
                <h3 style={{ margin: '18px 0 8px' }}>Requirements</h3><p className="pre muted">{p.requirements || '—'}</p>
                <dl className="kv mt16"><dt>Location</dt><dd>{p.work_location}</dd><dt>Slots</dt><dd>{p.slots}</dd><dt>Deadline</dt><dd>{fmtDate(p.deadline)}</dd></dl>
              </Card>
              <Card>
                <h3 style={{ marginBottom: 12 }}>Decision history</h3>
                {d.length === 0 ? <p className="muted">No decisions recorded yet.</p> : <div className="timeline">{d.map((x) => (
                  <div key={x.id} className={'tl ' + (x.decision === 'approved' ? 'done' : 'bad')}><div className="dot" /><b style={{ textTransform: 'capitalize' }}>{x.decision}</b><span>{fmtDateTime(x.decided_at)}{x.remarks ? ' — ' + x.remarks : ''}</span></div>))}</div>}
              </Card>
            </div>
            <Card>
              <h3 style={{ marginBottom: 12 }}>Approve or decline</h3>
              {msg && <div style={{ marginBottom: 14 }}><Banner type={msg.type}>{msg.text}</Banner></div>}
              {!pending ? <Banner type="info">Only postings awaiting approval can be decided.</Banner> : <>
                <Field label="Remarks" hint="Required when declining. Shown to the company."><textarea className="textarea" value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
                <div className="row"><button className="btn success grow" disabled={busy} onClick={() => decide('approved')}>Approve</button><button className="btn danger grow" disabled={busy} onClick={() => decide('declined')}>Decline</button></div>
              </>}
            </Card>
          </div>
        </>
      );
    }}</Async>
  );
}
