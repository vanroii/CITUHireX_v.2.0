'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Card, Chip, Empty, Icon, PageHeader } from '@/components/ui';
import { fmtDate, isPast } from '@/lib/format';

export default function BrowsePostings() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const state = useData(async () => {
    const sb = supabase();
    const [posts, apps] = await Promise.all([
      sb.from('ojt_postings').select('*,company_profiles(company_name,industry)').eq('status', 'approved').eq('is_active', true).order('created_at', { ascending: false }),
      sb.from('applications').select('posting_id').eq('student_id', user.id),
    ]);
    return { posts: ok(posts), applied: new Set(ok(apps).map((a) => a.posting_id)) };
  }, []);

  const locations = useMemo(() => [...new Set((state.data?.posts || []).map((p) => p.work_location).filter(Boolean))].sort(), [state.data]);

  return (
    <>
      <PageHeader title="Browse Postings" subtitle="Approved OJT opportunities from verified companies." />
      <Card style={{ marginBottom: 16 }}>
        <div className="row wrap">
          <div className="search"><Icon name="search" size={16} /><input className="input" placeholder="Search by title, company or keyword" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="select" style={{ width: 220 }} value={loc} onChange={(e) => setLoc(e.target.value)}>
            <option value="">All locations</option>
            {locations.map((l) => <option key={l}>{l}</option>)}
          </select>
          {(q || loc) && <button className="btn ghost" onClick={() => { setQ(''); setLoc(''); }}>Clear</button>}
        </div>
      </Card>
      <Async state={state}>{({ posts, applied }) => {
        const t = q.trim().toLowerCase();
        const list = posts.filter((p) => (!loc || p.work_location === loc) &&
          (!t || [p.title, p.description, p.requirements, p.company_profiles?.company_name].some((x) => (x || '').toLowerCase().includes(t))));
        if (list.length === 0) return <Card><Empty icon="search" title="No postings found">Try a different keyword or location.</Empty></Card>;
        return (
          <div className="grid g2">
            {list.map((p) => {
              const closed = isPast(p.deadline);
              return (
                <Card key={p.id}>
                  <div className="job">
                    <div className="row between" style={{ alignItems: 'flex-start' }}>
                      <div><h3>{p.title}</h3><div className="muted">{p.company_profiles?.company_name}</div></div>
                      {applied.has(p.id) ? <Chip color="blue">Applied</Chip> : closed ? <Chip color="gray">Closed</Chip> : <Chip color="green">Open</Chip>}
                    </div>
                    <p className="muted" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.description}</p>
                    <div className="meta">
                      <span><Icon name="pin" size={14} />{p.work_location}</span>
                      <span><Icon name="users" size={14} />{p.slots} slot{p.slots > 1 ? 's' : ''}</span>
                      <span><Icon name="calendar" size={14} />{p.deadline ? fmtDate(p.deadline) : 'No deadline'}</span>
                    </div>
                    <div className="row" style={{ justifyContent: 'flex-end' }}><Link className="btn secondary sm" href={`/student/postings/${p.id}`}>View details</Link></div>
                  </div>
                </Card>
              );
            })}
          </div>
        );
      }}</Async>
    </>
  );
}
