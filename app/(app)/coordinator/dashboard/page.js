'use client';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Card, Empty, PageHeader, Stat, StatusChip } from '@/components/ui';
import { fmtDate } from '@/lib/format';

export default function CoordinatorDashboard() {
  const state = useData(async () => {
    const sb = supabase();
    const [c, p, a] = await Promise.all([
      sb.from('company_profiles').select('user_id,company_name,verification_status,created_at'),
      sb.from('ojt_postings').select('id,title,status,created_at,company_profiles(company_name)'),
      sb.from('applications').select('id,status'),
    ]);
    return { c: ok(c), p: ok(p), a: ok(a) };
  }, []);
  return (
    <>
      <PageHeader title="Coordinator Dashboard" subtitle="Verify companies, approve postings and monitor OJT activity." />
      <Async state={state}>{({ c, p, a }) => {
        const pc = c.filter((x) => x.verification_status === 'pending');
        const pp = p.filter((x) => x.status === 'pending');
        return (
          <div className="col" style={{ gap: 16 }}>
            <div className="grid g4">
              <Stat icon="shield" value={pc.length} label="Companies awaiting verification" />
              <Stat icon="check" value={pp.length} label="Postings awaiting approval" />
              <Stat icon="briefcase" value={p.filter((x) => x.status === 'approved').length} label="Approved postings" />
              <Stat icon="file" value={a.length} label="Total applications" />
            </div>
            <div className="grid g2">
              <Card flush>
                <div className="card-head" style={{ padding: '18px 20px 0' }}><h3>Pending companies</h3><Link href="/coordinator/companies" className="small bold" style={{ color: 'var(--maroon)' }}>Open queue</Link></div>
                {pc.length === 0 ? <Empty icon="shield" title="All caught up" /> : pc.slice(0, 5).map((x) => (
                  <Link key={x.user_id} href={`/coordinator/companies/${x.user_id}`} className="list-item"><div className="grow"><div className="bold">{x.company_name}</div><div className="small muted">Registered {fmtDate(x.created_at)}</div></div><StatusChip kind="company" status="pending" /></Link>))}
              </Card>
              <Card flush>
                <div className="card-head" style={{ padding: '18px 20px 0' }}><h3>Pending postings</h3><Link href="/coordinator/postings" className="small bold" style={{ color: 'var(--maroon)' }}>Open queue</Link></div>
                {pp.length === 0 ? <Empty icon="check" title="All caught up" /> : pp.slice(0, 5).map((x) => (
                  <Link key={x.id} href={`/coordinator/postings/${x.id}`} className="list-item"><div className="grow"><div className="bold">{x.title}</div><div className="small muted">{x.company_profiles?.company_name}</div></div><StatusChip status="pending" /></Link>))}
              </Card>
            </div>
          </div>
        );
      }}</Async>
    </>
  );
}
