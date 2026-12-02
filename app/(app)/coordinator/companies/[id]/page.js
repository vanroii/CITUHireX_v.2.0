'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Banner, Card, Field, PageHeader, StatusChip } from '@/components/ui';
import { fmtDateTime } from '@/lib/format';

export default function VerifyCompany() {
  const { id } = useParams();
  const [remarks, setRemarks] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const state = useData(async () => {
    const sb = supabase();
    const [c, d] = await Promise.all([
      sb.from('company_profiles').select('*').eq('user_id', id).maybeSingle(),
      sb.from('approval_decisions').select('*').eq('target_type', 'company').eq('target_id', id).order('decided_at', { ascending: false }),
    ]);
    const u = await sb.from('users').select('email').eq('id', id).maybeSingle();
    return { c: ok(c), d: ok(d), email: u.data?.email };
  }, [id]);

  async function decide(decision) {
    setMsg(null);
    if (decision === 'rejected' && !remarks.trim()) return setMsg({ type: 'error', text: 'Remarks are required when rejecting a company.' });
    setBusy(true);
    const { error } = await supabase().rpc('decide_company', { p_company: id, p_decision: decision, p_remarks: remarks });
    setBusy(false);
    if (error) return setMsg({ type: 'error', text: error.message });
    setMsg({ type: 'success', text: decision === 'verified' ? 'Company verified. They have been notified.' : 'Company rejected. They have been notified.' });
    setRemarks('');
    state.reload();
  }

  return (
    <Async state={state}>{({ c, d, email }) => {
      if (!c) return <Banner type="error" title="Company not found" />;
      return (
        <>
          <PageHeader crumbs={[{ label: 'Company Verification', href: '/coordinator/companies' }, { label: c.company_name }]} title={c.company_name} actions={<StatusChip kind="company" status={c.verification_status} />} />
          <div className="split">
            <div className="col">
              <Card>
                <h3 style={{ marginBottom: 14 }}>Registration details</h3>
                <dl className="kv">
                  <dt>Company name</dt><dd>{c.company_name}</dd><dt>Address</dt><dd>{c.address}</dd><dt>Industry</dt><dd>{c.industry || '—'}</dd>
                  <dt>Contact person</dt><dd>{c.contact_person}</dd><dt>Contact number</dt><dd>{c.contact_no}</dd><dt>Email</dt><dd>{email}</dd>
                  <dt>Registered</dt><dd>{fmtDateTime(c.created_at)}</dd>
                </dl>
              </Card>
              <Card>
                <h3 style={{ marginBottom: 12 }}>Decision history</h3>
                {d.length === 0 ? <p className="muted">No decisions recorded yet.</p> : (
                  <div className="timeline">{d.map((x) => (
                    <div key={x.id} className={'tl ' + (x.decision === 'verified' ? 'done' : 'bad')}><div className="dot" /><b style={{ textTransform: 'capitalize' }}>{x.decision}</b><span>{fmtDateTime(x.decided_at)}{x.remarks ? ' — ' + x.remarks : ''}</span></div>))}</div>
                )}
              </Card>
            </div>
            <Card>
              <h3 style={{ marginBottom: 12 }}>Verify or reject</h3>
              {msg && <div style={{ marginBottom: 14 }}><Banner type={msg.type}>{msg.text}</Banner></div>}
              <Field label="Remarks" hint="Required when rejecting. Shown to the company."><textarea className="textarea" value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
              <div className="row"><button className="btn success grow" disabled={busy || c.verification_status === 'verified'} onClick={() => decide('verified')}>Verify</button><button className="btn danger grow" disabled={busy || c.verification_status === 'rejected'} onClick={() => decide('rejected')}>Reject</button></div>
              {c.verification_remarks && <p className="small muted mt12">Current remarks: {c.verification_remarks}</p>}
            </Card>
          </div>
        </>
      );
    }}</Async>
  );
}
