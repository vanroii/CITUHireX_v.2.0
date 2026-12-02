'use client';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Card, Empty, PageHeader, Stat } from '@/components/ui';
import { timeAgo } from '@/lib/format';

export default function AdminDashboard() {
  const state = useData(async () => {
    const sb = supabase();
    const [u, l] = await Promise.all([
      sb.from('users').select('id,role,account_status'),
      sb.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(6),
    ]);
    return { u: ok(u), l: ok(l) };
  }, []);
  return (
    <>
      <PageHeader title="Administrator Dashboard" subtitle="Manage accounts, settings and system activity." />
      <Async state={state}>{({ u, l }) => (
        <div className="col" style={{ gap: 16 }}>
          <div className="grid g4">
            <Stat icon="users" value={u.length} label="Total users" />
            <Stat icon="user" value={u.filter((x) => x.role === 'student').length} label="Students" />
            <Stat icon="building" value={u.filter((x) => x.role === 'company').length} label="Companies" />
            <Stat icon="lock" value={u.filter((x) => x.account_status === 'inactive').length} label="Inactive accounts" />
          </div>
          <Card flush>
            <div className="card-head" style={{ padding: '18px 20px 0' }}><h3>Recent activity</h3><Link href="/admin/activity" className="small bold" style={{ color: 'var(--maroon)' }}>View all</Link></div>
            {l.length === 0 ? <Empty icon="activity" title="No activity yet" /> : l.map((x) => (
              <div key={x.id} className="list-item"><div className="grow bold">{x.action}</div><div className="small muted">{x.target_type}</div><div className="small lo">{timeAgo(x.created_at)}</div></div>))}
          </Card>
        </div>
      )}</Async>
    </>
  );
}
