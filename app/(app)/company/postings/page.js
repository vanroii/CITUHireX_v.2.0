'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Banner, Card, Empty, Icon, Modal, PageHeader, StatusChip, Tabs } from '@/components/ui';
import { fmtDate } from '@/lib/format';

export default function CompanyPostings() {
  const { user, profile } = useAuth();
  const sp = useSearchParams();
  const [tab, setTab] = useState('all');
  const [confirm, setConfirm] = useState(null); // {kind:'close'|'delete', p}
  const [busy, setBusy] = useState(false);
  const verified = profile?.verification_status === 'verified';
  const state = useData(async () => ok(await supabase().from('ojt_postings').select('*,applications(id)').eq('company_id', user.id).order('created_at', { ascending: false })), []);

  async function act() {
    setBusy(true);
    const sb = supabase();
    const r = confirm.kind === 'close'
      ? await sb.from('ojt_postings').update({ status: 'closed' }).eq('id', confirm.p.id)
      : await sb.from('ojt_postings').delete().eq('id', confirm.p.id);
    setBusy(false);
    if (r.error) return alert(r.error.message);
    setConfirm(null);
    state.reload();
  }

  return (
    <>
      <PageHeader title="My Postings" subtitle="Create and manage your OJT opportunities." actions={verified ? <Link href="/company/postings/new" className="btn primary"><Icon name="plus" /> New posting</Link> : <button className="btn primary" disabled><Icon name="lock" size={16} /> New posting</button>} />
      <div className="col" style={{ gap: 16 }}>
        {!verified && <Banner type="warn" title="Posting is locked">{profile?.verification_status === 'rejected' ? 'Your company verification was rejected.' : 'Your company is pending verification.'} You can create and submit postings once an OJT Coordinator verifies your company.</Banner>}
        {sp.get('saved') === 'pending' && <Banner type="success" title="Submitted for approval">The OJT Coordinator will review your posting shortly.</Banner>}
        {sp.get('saved') === 'draft' && <Banner type="success" title="Draft saved">You can edit it and submit it for approval any time.</Banner>}
        <Async state={state}>{(posts) => {
          const n = (s) => posts.filter((p) => p.status === s).length;
          const tabs = [{ key: 'all', label: 'All', count: posts.length }, ...['draft', 'pending', 'approved', 'declined', 'closed'].map((s) => ({ key: s, label: s[0].toUpperCase() + s.slice(1), count: n(s) }))];
          const list = tab === 'all' ? posts : posts.filter((p) => p.status === tab);
          return (
            <>
              <Tabs tabs={tabs} value={tab} onChange={setTab} />
              <Card flush>
                {list.length === 0 ? <Empty icon="briefcase" title="No postings here" /> : (
                  <div className="table-wrap"><table className="table">
                    <thead><tr><th>Title</th><th>Location</th><th>Slots</th><th>Deadline</th><th>Applicants</th><th>Status</th><th /></tr></thead>
                    <tbody>{list.map((p) => (
                      <tr key={p.id}>
                        <td><div className="bold">{p.title}</div>{p.status === 'declined' && p.remarks && <div className="small" style={{ color: 'var(--red)' }}>Declined: {p.remarks}</div>}</td>
                        <td>{p.work_location}</td><td>{p.slots}</td><td>{fmtDate(p.deadline)}</td><td>{p.applications?.length || 0}</td>
                        <td><StatusChip status={p.status} /></td>
                        <td><div className="row" style={{ justifyContent: 'flex-end' }}>
                          {['draft', 'declined'].includes(p.status) && <Link className="btn sm ghost" href={`/company/postings/${p.id}/edit`}><Icon name="edit" size={15} /> Edit</Link>}
                          {p.status === 'approved' && <button className="btn sm ghost" onClick={() => setConfirm({ kind: 'close', p })}>Close</button>}
                          {['draft', 'declined'].includes(p.status) && <button className="btn sm ghost" style={{ color: 'var(--red)' }} onClick={() => setConfirm({ kind: 'delete', p })}><Icon name="trash" size={15} /></button>}
                        </div></td>
                      </tr>))}</tbody></table></div>
                )}
              </Card>
              {confirm && (
                <Modal title={confirm.kind === 'close' ? 'Close this posting?' : 'Delete this posting?'} onClose={() => setConfirm(null)}
                  footer={<><button className="btn ghost" onClick={() => setConfirm(null)}>Cancel</button><button className={'btn ' + (confirm.kind === 'delete' ? 'danger' : 'primary')} disabled={busy} onClick={act}>{confirm.kind === 'close' ? 'Close posting' : 'Delete'}</button></>}>
                  <p>{confirm.kind === 'close' ? <>Students will no longer be able to apply to <b>{confirm.p.title}</b>. Existing applications are kept.</> : <><b>{confirm.p.title}</b> will be permanently deleted.</>}</p>
                </Modal>
              )}
            </>
          );
        }}</Async>
      </div>
    </>
  );
}
