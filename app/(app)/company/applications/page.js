'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Card, Empty, PageHeader, StatusChip } from '@/components/ui';
import { fmtDate } from '@/lib/format';

export default function CompanyApplications() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const [posting, setPosting] = useState('');
  const state = useData(async () => ok(await supabase().from('applications')
    .select('id,status,submitted_at,posting_id,student_profiles(full_name,program,year_level),ojt_postings!inner(title,company_id)')
    .eq('ojt_postings.company_id', user.id).order('submitted_at', { ascending: false })), []);

  return (
    <>
      <PageHeader title="Applications" subtitle="Review students who applied to your postings." />
      <Async state={state}>{(apps) => {
        const titles = [...new Map(apps.map((a) => [a.posting_id, a.ojt_postings?.title])).entries()];
        const list = apps.filter((a) => (!status || a.status === status) && (!posting || a.posting_id === posting));
        return (
          <>
            <Card style={{ marginBottom: 16 }}>
              <div className="row wrap">
                <select className="select" style={{ width: 240 }} value={posting} onChange={(e) => setPosting(e.target.value)}><option value="">All postings</option>{titles.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select>
                <select className="select" style={{ width: 200 }} value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All statuses</option><option value="submitted">Submitted</option><option value="under_review">Under Review</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option>
                </select>
              </div>
            </Card>
            <Card flush>
              {list.length === 0 ? <Empty icon="users" title="No applications found" /> : (
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>Applicant</th><th>Posting</th><th>Applied</th><th>Status</th><th /></tr></thead>
                  <tbody>{list.map((a) => (
                    <tr key={a.id}>
                      <td><div className="bold">{a.student_profiles?.full_name}</div><div className="small muted">{a.student_profiles?.program} · {a.student_profiles?.year_level}</div></td>
                      <td>{a.ojt_postings?.title}</td><td>{fmtDate(a.submitted_at)}</td><td><StatusChip status={a.status} /></td>
                      <td style={{ textAlign: 'right' }}><Link href={`/company/applications/${a.id}`} className="btn sm secondary">Review</Link></td>
                    </tr>))}</tbody></table></div>
              )}
            </Card>
          </>
        );
      }}</Async>
    </>
  );
}
