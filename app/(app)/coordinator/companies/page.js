'use client';
import { useState } from 'react';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Card, Empty, PageHeader, StatusChip, Tabs } from '@/components/ui';
import { fmtDate } from '@/lib/format';

export default function CompanyQueue() {
  const [tab, setTab] = useState('pending');
  const state = useData(async () => ok(await supabase().from('company_profiles').select('*').order('created_at', { ascending: false })), []);
  return (
    <>
      <PageHeader title="Company Verification" subtitle="Review company registrations before they can post." />
      <Async state={state}>{(cs) => {
        const n = (s) => cs.filter((c) => c.verification_status === s).length;
        const tabs = [{ key: 'pending', label: 'Pending', count: n('pending') }, { key: 'verified', label: 'Verified', count: n('verified') }, { key: 'rejected', label: 'Rejected', count: n('rejected') }, { key: 'all', label: 'All', count: cs.length }];
        const list = tab === 'all' ? cs : cs.filter((c) => c.verification_status === tab);
        return (
          <>
            <Tabs tabs={tabs} value={tab} onChange={setTab} />
            <Card flush>
              {list.length === 0 ? <Empty icon="shield" title="Nothing here" /> : (
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>Company</th><th>Contact person</th><th>Industry</th><th>Registered</th><th>Status</th><th /></tr></thead>
                  <tbody>{list.map((c) => (
                    <tr key={c.user_id}><td className="bold">{c.company_name}</td><td>{c.contact_person}</td><td>{c.industry || '—'}</td><td>{fmtDate(c.created_at)}</td>
                      <td><StatusChip kind="company" status={c.verification_status} /></td>
                      <td style={{ textAlign: 'right' }}><Link className="btn sm secondary" href={`/coordinator/companies/${c.user_id}`}>{c.verification_status === 'pending' ? 'Review' : 'View'}</Link></td></tr>))}</tbody></table></div>
              )}
            </Card>
          </>
        );
      }}</Async>
    </>
  );
}
