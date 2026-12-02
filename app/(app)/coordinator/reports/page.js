'use client';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Card, Icon, PageHeader, Stat } from '@/components/ui';

function Bars({ rows, gold }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return rows.map(([l, v]) => (
    <div className="bar-row" key={l}><span>{l}</span><div className="bar"><i className={gold ? 'gold' : ''} style={{ width: (v / max) * 100 + '%' }} /></div><b>{v}</b></div>
  ));
}

export default function Reports() {
  const state = useData(async () => {
    const sb = supabase();
    const [c, p, a, s] = await Promise.all([
      sb.from('company_profiles').select('user_id,company_name,verification_status'),
      sb.from('ojt_postings').select('id,company_id,status,slots'),
      sb.from('applications').select('id,status,posting_id'),
      sb.from('student_profiles').select('user_id'),
    ]);
    return { c: ok(c), p: ok(p), a: ok(a), s: ok(s) };
  }, []);
  return (
    <>
      <PageHeader title="Reports & Analytics" subtitle="Platform-wide OJT statistics." actions={<button className="btn ghost" onClick={() => window.print()}><Icon name="download" size={16} /> Print / Save PDF</button>} />
      <Async state={state}>{({ c, p, a, s }) => {
        const cnt = (arr, k, v) => arr.filter((x) => x[k] === v).length;
        const byCompany = c.map((co) => {
          const ps = p.filter((x) => x.company_id === co.user_id);
          const ids = new Set(ps.map((x) => x.id));
          const ap = a.filter((x) => ids.has(x.posting_id));
          return { name: co.company_name, postings: ps.length, apps: ap.length, accepted: cnt(ap, 'status', 'accepted') };
        }).sort((x, y) => y.apps - x.apps);
        const rate = a.length ? Math.round((cnt(a, 'status', 'accepted') / a.length) * 100) : 0;
        return (
          <div className="col" style={{ gap: 16 }}>
            <div className="grid g4">
              <Stat icon="users" value={s.length} label="Registered students" />
              <Stat icon="building" value={cnt(c, 'verification_status', 'verified')} label="Verified companies" />
              <Stat icon="briefcase" value={cnt(p, 'status', 'approved')} label="Approved postings" />
              <Stat icon="check" value={rate + '%'} label="Acceptance rate" />
            </div>
            <div className="grid g2">
              <Card><h3 style={{ marginBottom: 14 }}>Applications by status</h3><Bars rows={[['Submitted', cnt(a, 'status', 'submitted')], ['Under Review', cnt(a, 'status', 'under_review')], ['Accepted', cnt(a, 'status', 'accepted')], ['Rejected', cnt(a, 'status', 'rejected')]]} /></Card>
              <Card><h3 style={{ marginBottom: 14 }}>Postings by status</h3><Bars gold rows={[['Draft', cnt(p, 'status', 'draft')], ['Pending', cnt(p, 'status', 'pending')], ['Approved', cnt(p, 'status', 'approved')], ['Declined', cnt(p, 'status', 'declined')], ['Closed', cnt(p, 'status', 'closed')]]} /></Card>
            </div>
            <Card flush>
              <div className="card-head" style={{ padding: '18px 20px 0' }}><h3>Summary by company</h3></div>
              <div className="table-wrap"><table className="table">
                <thead><tr><th>Company</th><th>Postings</th><th>Applications</th><th>Accepted</th></tr></thead>
                <tbody>{byCompany.map((r) => <tr key={r.name}><td className="bold">{r.name}</td><td>{r.postings}</td><td>{r.apps}</td><td>{r.accepted}</td></tr>)}</tbody></table></div>
            </Card>
          </div>
        );
      }}</Async>
    </>
  );
}
