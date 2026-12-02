'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Card, Empty, PageHeader, StatusChip, Tabs } from '@/components/ui';
import { fmtDate } from '@/lib/format';

export default function PostingQueue() {
  const [tab, setTab] = useState('pending');
  const state = useData(async () => ok(await supabase().from('ojt_postings').select('*,company_profiles(company_name)').neq('status', 'draft').order('updated_at', { ascending: false })), []);
  return (
    <>
      <PageHeader title="Posting Approval" subtitle="Approve or decline postings submitted by verified companies." />
      <Async state={state}>{(ps) => {
        const n = (s) => ps.filter((p) => p.status === s).length;
        const tabs = [{ key: 'pending', label: 'Pending', count: n('pending') }, { key: 'approved', label: 'Approved', count: n('approved') }, { key: 'declined', label: 'Declined', count: n('declined') }, { key: 'all', label: 'All', count: ps.length }];
        const list = tab === 'all' ? ps : ps.filter((p) => p.status === tab);
        return (
          <>
            <Tabs tabs={tabs} value={tab} onChange={setTab} />
            <Card flush>
              {list.length === 0 ? <Empty icon="check" title="Nothing here" /> : (
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>Posting</th><th>Company</th><th>Location</th><th>Deadline</th><th>Status</th><th /></tr></thead>
                  <tbody>{list.map((p) => (
                    <tr key={p.id}><td className="bold">{p.title}</td><td>{p.company_profiles?.company_name}</td><td>{p.work_location}</td><td>{fmtDate(p.deadline)}</td><td><StatusChip status={p.status} /></td>
                      <td style={{ textAlign: 'right' }}><Link className="btn sm secondary" href={`/coordinator/postings/${p.id}`}>{p.status === 'pending' ? 'Review' : 'View'}</Link></td></tr>))}</tbody></table></div>
              )}
            </Card>
          </>
        );
      }}</Async>
    </>
  );
}
