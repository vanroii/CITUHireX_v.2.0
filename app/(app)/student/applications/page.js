'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Card, Empty, PageHeader, StatusChip, Tabs } from '@/components/ui';
import { fmtDate } from '@/lib/format';

export default function MyApplications() {
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const state = useData(async () => ok(await supabase().from('applications')
    .select('id,status,submitted_at,updated_at,ojt_postings(title,work_location,company_profiles(company_name))')
    .eq('student_id', user.id).order('submitted_at', { ascending: false })), []);

  return (
    <>
      <PageHeader title="My Applications" subtitle="Track the status of every application you've submitted." />
      <Async state={state}>{(apps) => {
        const n = (s) => apps.filter((a) => a.status === s).length;
        const tabs = [{ key: 'all', label: 'All', count: apps.length }, { key: 'submitted', label: 'Submitted', count: n('submitted') }, { key: 'under_review', label: 'Under Review', count: n('under_review') }, { key: 'accepted', label: 'Accepted', count: n('accepted') }, { key: 'rejected', label: 'Rejected', count: n('rejected') }];
        const list = tab === 'all' ? apps : apps.filter((a) => a.status === tab);
        return (
          <>
            <Tabs tabs={tabs} value={tab} onChange={setTab} />
            <Card flush>
              {list.length === 0 ? <Empty icon="file" title="No applications here" action={<Link href="/student/postings" className="btn primary">Browse postings</Link>}>Applications you submit will appear in this list.</Empty> :
                list.map((a) => (
                  <Link key={a.id} href={`/student/applications/${a.id}`} className="list-item">
                    <div className="grow"><div className="bold">{a.ojt_postings?.title}</div>
                      <div className="small muted">{a.ojt_postings?.company_profiles?.company_name} · {a.ojt_postings?.work_location}</div></div>
                    <div className="small muted" style={{ textAlign: 'right' }}>Applied<br />{fmtDate(a.submitted_at)}</div>
                    <StatusChip status={a.status} />
                  </Link>
                ))}
            </Card>
          </>
        );
      }}</Async>
    </>
  );
}
