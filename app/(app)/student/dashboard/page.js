'use client';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Card, Icon, PageHeader, StatusChip } from '@/components/ui';
import { fmtDate, timeAgo } from '@/lib/format';
import '../student.css';

const short = (d) => (d ? fmtDate(d).replace(/,\s*\d{4}$/, '') : '—');

export default function StudentDashboard() {
  const { profile, unread } = useAuth();
  const state = useData(async () => {
    const sb = supabase();
    const uid = (await sb.auth.getUser()).data.user.id;
    const [apps, docs, nts] = await Promise.all([
      sb.from('applications').select('id,status,submitted_at,ojt_postings(title,company_profiles(company_name))').eq('student_id', uid).order('submitted_at', { ascending: false }),
      sb.from('student_documents').select('id,document_type').eq('student_id', uid),
      sb.from('notifications').select('id,message,created_at').eq('user_id', uid).order('created_at', { ascending: false }).limit(3),
    ]);
    return { apps: ok(apps), docs: ok(docs), nts: nts.error ? [] : nts.data || [] };
  }, []);

  const fields = profile ? [profile.full_name, profile.program, profile.year_level, profile.contact_no, profile.preferred_location, profile.skills] : [];
  const pct = fields.length ? Math.round((fields.filter((x) => x && String(x).trim()).length / fields.length) * 100) : 0;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${profile?.full_name || 'Student'}. Here is a summary of your OJT applications.`} />
      <Async state={state}>{({ apps, docs, nts }) => {
        const count = (s) => apps.filter((a) => a.status === s).length;
        const has = (t) => docs.some((d) => d.document_type === t);
        const stats = [['Applications submitted', apps.length], ['Under review', count('under_review')], ['Accepted', count('accepted')], ['Unread notifications', unread || 0]];
        const tasks = [[`Complete your profile (${pct}%)`, pct >= 100, '/student/profile'], ['Upload resume', has('resume'), '/student/documents'], ['Upload referral letter', has('referral_letter'), '/student/documents']];
        return (
          <div className="col" style={{ gap: 18 }}>
            <div className="st-stats">{stats.map(([l, v]) => <div key={l} className="st-stat"><div className="l">{l}</div><div className="v">{v}</div></div>)}</div>
            <div className="st-actions">
              <Link href="/student/postings" className="btn primary">Browse OJT postings</Link>
              <Link href="/student/documents" className="btn secondary">Manage documents</Link>
              <Link href="/student/profile" className="btn secondary">Update profile</Link>
            </div>
            <div className="st-dash">
              <Card>
                <h3 className="st-h">My application status</h3>
                {apps.length === 0 ? <p className="muted">No applications yet. Browse approved postings and apply.</p> : (
                  <div className="st-tbl table-wrap"><table className="table">
                    <thead><tr><th>Company</th><th>Position</th><th>Applied</th><th>Status</th></tr></thead>
                    <tbody>{apps.slice(0, 5).map((a) => (
                      <tr key={a.id}>
                        <td>{a.ojt_postings?.company_profiles?.company_name}</td>
                        <td><Link href={`/student/applications/${a.id}`}>{a.ojt_postings?.title}</Link></td>
                        <td>{short(a.submitted_at)}</td>
                        <td><StatusChip status={a.status} /></td>
                      </tr>))}</tbody>
                  </table></div>
                )}
                <div style={{ marginTop: 12 }}><Link href="/student/applications" className="st-link">View all applications</Link></div>
              </Card>
              <div className="col">
                <Card>
                  <h3 className="st-h">Pending tasks</h3>
                  <div className="st-tasks">{tasks.map(([t, done, href]) => (
                    <Link key={t} href={href} className="it">
                      <span className={'st-box' + (done ? ' on' : '')}>{done && <Icon name="check" size={12} />}</span>
                      <span style={done ? { color: 'var(--lo)', textDecoration: 'line-through' } : undefined}>{t}</span>
                    </Link>))}</div>
                </Card>
                <Card>
                  <h3 className="st-h">Recent notifications</h3>
                  {nts.length === 0 ? <p className="muted small">No notifications yet.</p> : nts.map((n) => (
                    <Link key={n.id} href="/notifications" className="st-ntf"><div className="av" /><div><b>{n.message}</b><span>{timeAgo(n.created_at)}</span></div></Link>
                  ))}
                </Card>
              </div>
            </div>
          </div>
        );
      }}</Async>
    </>
  );
}
