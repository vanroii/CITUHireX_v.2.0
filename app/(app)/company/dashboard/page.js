'use client';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Banner, Card, Empty, PageHeader, StatusChip } from '@/components/ui';
import { fmtDate, timeAgo } from '@/lib/format';
import '../company.css';

export default function CompanyDashboard() {
  const { profile, user } = useAuth();
  const state = useData(async () => {
    const sb = supabase();
    const [posts, apps] = await Promise.all([
      sb.from('ojt_postings').select('id,title,status').eq('company_id', user.id),
      sb.from('applications').select('id,status,submitted_at,student_profiles(full_name,program),ojt_postings!inner(title,company_id)').eq('ojt_postings.company_id', user.id).order('submitted_at', { ascending: false }),
    ]);
    const nt = await sb.from('notifications').select('id,message,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(2);
    const um = await sb.from('messages').select('id', { count: 'exact', head: true }).eq('recipient_id', user.id).eq('is_read', false);
    return { posts: ok(posts), apps: ok(apps), ntfs: nt.data || [], unreadMsgs: um.count || 0 };
  }, []);
  const v = profile?.verification_status;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={<span className="cmp-sub">{profile?.company_name || 'Company'}<i />Verification status: {v ? v[0].toUpperCase() + v.slice(1) : '—'}</span>} />
      <div className="col" style={{ gap: 16 }}>
        {v === 'pending' && <Banner type="warn" title="Verification pending">An OJT Coordinator is reviewing your company. You can complete your profile, but posting is locked until you are verified.</Banner>}
        {v === 'rejected' && <Banner type="error" title="Verification rejected">{profile?.verification_remarks || 'Your registration was rejected.'} <Link href="/company/profile" style={{ fontWeight: 700, textDecoration: 'underline' }}>Update your profile</Link> to resubmit.</Banner>}
        <Async state={state}>{({ posts, apps, ntfs, unreadMsgs }) => {
          const n = (s) => posts.filter((p) => p.status === s).length;
          const newApps = apps.filter((a) => a.status === 'submitted').length;
          const waiting = apps.filter((a) => ['submitted', 'under_review'].includes(a.status));
          return (
            <>
              <div className="cmp-stats">
                <div className="cmp-stat"><div className="l">Active postings</div><div className="v">{n('approved')}</div></div>
                <div className="cmp-stat"><div className="l">Pending approval</div><div className="v">{n('pending')}</div></div>
                <div className="cmp-stat"><div className="l">New applications</div><div className="v">{newApps}</div></div>
                <div className="cmp-stat"><div className="l">Unread messages</div><div className="v">{unreadMsgs}</div></div>
              </div>
              <div className="cmp-actions">
                <Link href="/company/postings/new" className="btn gold">+ Create posting</Link>
                <Link href="/company/applications" className="btn ghost">Review applications</Link>
                <Link href="/messages" className="btn ghost">Open messages</Link>
              </div>
              <div className="cmp-two">
                <Card>
                  <h3>Applications awaiting review</h3>
                  {waiting.length === 0 ? <Empty icon="file" title="No applications yet">Applications will show up here once students apply to your approved postings.</Empty> : (
                    <div className="cmp-tbl"><table className="table">
                      <thead><tr><th>Applicant</th><th>Posting</th><th>Applied</th><th>Status</th></tr></thead>
                      <tbody>{waiting.slice(0, 3).map((a) => (
                        <tr key={a.id}>
                          <td><Link href={`/company/applications/${a.id}`}>{a.student_profiles?.full_name}</Link></td>
                          <td>{a.ojt_postings?.title}</td><td>{fmtDate(a.submitted_at)}</td><td><StatusChip status={a.status} /></td>
                        </tr>))}</tbody></table></div>
                  )}
                  <Link href="/company/applications" className="cmp-link">View all applications</Link>
                </Card>
                <div className="col" style={{ gap: 20 }}>
                  <Card>
                    <h3>My posting status</h3>
                    {posts.length === 0 ? <p className="muted small">No postings yet.</p> : posts.slice(0, 4).map((p) => (
                      <div key={p.id} className="cmp-side-row"><span>{p.title}</span><StatusChip status={p.status} /></div>
                    ))}
                  </Card>
                  <Card>
                    <h3 style={{ marginBottom: 4 }}>Recent notifications</h3>
                    {ntfs.length === 0 ? <p className="muted small">No notifications.</p> : ntfs.map((x) => (
                      <div key={x.id} className="cmp-ntf"><span className="c" /><div><div className="small" style={{ color: 'var(--ink)' }}>{x.message}</div><div className="small lo">{timeAgo(x.created_at)}</div></div></div>
                    ))}
                  </Card>
                </div>
              </div>
            </>
          );
        }}</Async>
      </div>
    </>
  );
}
