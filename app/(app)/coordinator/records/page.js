'use client';
import { useState } from 'react';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Card, Empty, Icon, PageHeader, StatusChip, Tabs } from '@/components/ui';
import { fmtDate } from '@/lib/format';

export default function MonitorRecords() {
  const [tab, setTab] = useState('companies');
  const [q, setQ] = useState('');
  const state = useData(async () => {
    const sb = supabase();
    const [c, p, a] = await Promise.all([
      sb.from('company_profiles').select('*').order('company_name'),
      sb.from('ojt_postings').select('*,company_profiles(company_name)').order('created_at', { ascending: false }),
      sb.from('applications').select('*,student_profiles(full_name,program),ojt_postings(title,company_profiles(company_name))').order('submitted_at', { ascending: false }),
    ]);
    return { c: ok(c), p: ok(p), a: ok(a) };
  }, []);
  const t = q.trim().toLowerCase();
  const has = (...v) => !t || v.some((x) => (x || '').toLowerCase().includes(t));
  return (
    <>
      <PageHeader title="Monitor Records" subtitle="Read-only view of companies, postings and applications." />
      <Async state={state}>{({ c, p, a }) => {
        const cs = c.filter((x) => has(x.company_name, x.contact_person, x.industry));
        const ps = p.filter((x) => has(x.title, x.work_location, x.company_profiles?.company_name));
        const as = a.filter((x) => has(x.student_profiles?.full_name, x.ojt_postings?.title, x.ojt_postings?.company_profiles?.company_name));
        return (
          <>
            <Tabs tabs={[{ key: 'companies', label: 'Companies', count: cs.length }, { key: 'postings', label: 'Postings', count: ps.length }, { key: 'applications', label: 'Applications', count: as.length }]} value={tab} onChange={setTab} />
            <div className="search" style={{ marginBottom: 14, maxWidth: 420 }}><Icon name="search" size={16} /><input className="input" placeholder="Search records" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Card flush><div className="table-wrap">
              {tab === 'companies' && (cs.length ? <table className="table"><thead><tr><th>Company</th><th>Contact person</th><th>Industry</th><th>Registered</th><th>Status</th></tr></thead><tbody>{cs.map((x) => <tr key={x.user_id}><td className="bold">{x.company_name}</td><td>{x.contact_person}</td><td>{x.industry || '—'}</td><td>{fmtDate(x.created_at)}</td><td><StatusChip kind="company" status={x.verification_status} /></td></tr>)}</tbody></table> : <Empty title="No records" />)}
              {tab === 'postings' && (ps.length ? <table className="table"><thead><tr><th>Posting</th><th>Company</th><th>Location</th><th>Slots</th><th>Deadline</th><th>Status</th></tr></thead><tbody>{ps.map((x) => <tr key={x.id}><td className="bold">{x.title}</td><td>{x.company_profiles?.company_name}</td><td>{x.work_location}</td><td>{x.slots}</td><td>{fmtDate(x.deadline)}</td><td><StatusChip status={x.status} /></td></tr>)}</tbody></table> : <Empty title="No records" />)}
              {tab === 'applications' && (as.length ? <table className="table"><thead><tr><th>Student</th><th>Posting</th><th>Company</th><th>Applied</th><th>Status</th></tr></thead><tbody>{as.map((x) => <tr key={x.id}><td><div className="bold">{x.student_profiles?.full_name}</div><div className="small muted">{x.student_profiles?.program}</div></td><td>{x.ojt_postings?.title}</td><td>{x.ojt_postings?.company_profiles?.company_name}</td><td>{fmtDate(x.submitted_at)}</td><td><StatusChip status={x.status} /></td></tr>)}</tbody></table> : <Empty title="No records" />)}
            </div></Card>
          </>
        );
      }}</Async>
    </>
  );
}
