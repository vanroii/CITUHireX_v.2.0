'use client';
import { useState } from 'react';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { Async, Card, Chip, Empty, PageHeader } from '@/components/ui';
import { fmtDateTime } from '@/lib/format';

export default function SystemActivity() {
  const [type, setType] = useState('');
  const state = useData(async () => {
    const sb = supabase();
    const [l, d] = await Promise.all([
      sb.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(300),
      sb.from('directory_all').select('id,display_name,role'),
    ]);
    return { l: ok(l), names: Object.fromEntries(ok(d).map((x) => [x.id, x])) };
  }, []);
  return (
    <>
      <PageHeader title="System Activity" subtitle="Audit trail of important actions (latest 300)." />
      <Async state={state}>{({ l, names }) => {
        const types = [...new Set(l.map((x) => x.target_type).filter(Boolean))];
        const list = l.filter((x) => !type || x.target_type === type);
        return (
          <>
            <Card style={{ marginBottom: 16 }}><select className="select" style={{ width: 220 }} value={type} onChange={(e) => setType(e.target.value)}><option value="">All targets</option>{types.map((t) => <option key={t}>{t}</option>)}</select></Card>
            <Card flush>
              {list.length === 0 ? <Empty icon="activity" title="No activity recorded" /> : (
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead>
                  <tbody>{list.map((x) => (
                    <tr key={x.id}><td className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(x.created_at)}</td>
                      <td>{names[x.actor_id]?.display_name || 'System'}</td><td className="bold">{x.action}</td><td>{x.target_type && <Chip>{x.target_type}</Chip>}</td></tr>))}</tbody></table></div>
              )}
            </Card>
          </>
        );
      }}</Async>
    </>
  );
}
