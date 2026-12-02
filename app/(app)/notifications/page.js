'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Card, Empty, Icon, PageHeader, Tabs } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { notifLink } from '@/lib/nav';

const ICON = { message: 'mail', application_status: 'file', posting_decision: 'check', new_application: 'users', company_verification: 'shield' };

export default function Notifications() {
  const router = useRouter();
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const state = useData(async () => ok(await supabase().from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(200)), []);

  async function open(n) {
    if (!n.is_read) await supabase().from('notifications').update({ is_read: true }).eq('id', n.id);
    router.push(notifLink(n));
  }
  async function markAll() {
    await supabase().from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    state.reload();
  }

  return (
    <>
      <PageHeader title="Notifications" subtitle="Updates about applications, postings and messages." actions={<button className="btn ghost" onClick={markAll}><Icon name="check" size={16} /> Mark all as read</button>} />
      <Async state={state}>{(list) => {
        const unread = list.filter((n) => !n.is_read);
        const shown = tab === 'unread' ? unread : list;
        return (
          <>
            <Tabs tabs={[{ key: 'all', label: 'All', count: list.length }, { key: 'unread', label: 'Unread', count: unread.length }]} value={tab} onChange={setTab} />
            <Card flush>
              {shown.length === 0 ? <Empty icon="bell" title="You're all caught up">No notifications to show.</Empty> : shown.map((n) => (
                <button key={n.id} className={'ntf' + (n.is_read ? '' : ' unread')} onClick={() => open(n)}>
                  <div className="ic"><Icon name={ICON[n.type] || 'bell'} /></div>
                  <div className="grow"><div className={n.is_read ? '' : 'bold'}>{n.message}</div><div className="small lo">{timeAgo(n.created_at)}</div></div>
                  {!n.is_read && <span className="dotu" />}
                </button>))}
            </Card>
          </>
        );
      }}</Async>
    </>
  );
}
