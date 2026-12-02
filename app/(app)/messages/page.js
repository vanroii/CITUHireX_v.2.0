'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth';
import { Avatar, Banner, Card, Empty, Field, Icon, Loading, Modal, PageHeader } from '@/components/ui';
import { timeAgo, fmtDateTime, ROLE_LABEL } from '@/lib/format';

export default function Messages() {
  const { user } = useAuth();
  const sp = useSearchParams();
  const [msgs, setMsgs] = useState(null);
  const [dir, setDir] = useState({});
  const [sel, setSel] = useState(null);
  const [reply, setReply] = useState('');
  const [compose, setCompose] = useState(null); // {to, subject, content, search}
  const [people, setPeople] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef();

  async function load() {
    const sb = supabase();
    const m = ok(await sb.from('messages').select('*').or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order('sent_at', { ascending: true }));
    const d = ok(await sb.from('directory').select('*'));
    setDir(Object.fromEntries(d.map((x) => [x.id, x])));
    setPeople(d.filter((x) => x.id !== user.id));
    setMsgs(m);
  }
  useEffect(() => {
    load();
    const sb = supabase();
    const ch = sb.channel('msgs-' + user.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'recipient_id=eq.' + user.id }, load)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, []);

  // deep link: /messages?to=<userId>&subject=...
  useEffect(() => {
    const to = sp.get('to');
    if (to && msgs) {
      if (msgs.some((m) => m.sender_id === to || m.recipient_id === to)) setSel(to);
      else setCompose({ to, subject: sp.get('subject') || '', content: '', search: '' });
    }
  }, [sp, msgs === null]);

  const convs = useMemo(() => {
    const map = new Map();
    (msgs || []).forEach((m) => {
      const other = m.sender_id === user.id ? m.recipient_id : m.sender_id;
      const c = map.get(other) || { other, items: [], unread: 0 };
      c.items.push(m);
      if (m.recipient_id === user.id && !m.is_read) c.unread++;
      map.set(other, c);
    });
    return [...map.values()].sort((a, b) => new Date(b.items.at(-1).sent_at) - new Date(a.items.at(-1).sent_at));
  }, [msgs]);

  const cur = convs.find((c) => c.other === sel);
  useEffect(() => {
    if (!cur || cur.unread === 0) return;
    supabase().from('messages').update({ is_read: true }).eq('sender_id', cur.other).eq('recipient_id', user.id).eq('is_read', false)
      .then(() => supabase().from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('type', 'message').eq('is_read', false))
      .then(load);
  }, [sel, cur?.unread]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [sel, msgs?.length]);

  async function send(to, subject, content, done) {
    setErr('');
    if (!content.trim()) return setErr('Message cannot be empty.');
    setBusy(true);
    const { error } = await supabase().from('messages').insert({ sender_id: user.id, recipient_id: to, subject: subject?.trim() || null, content: content.trim() });
    setBusy(false);
    if (error) return setErr(error.message);
    done();
    await load();
  }

  const name = (id) => dir[id]?.display_name || 'Unknown user';
  const matches = compose ? people.filter((p) => !compose.search || (p.display_name + p.email).toLowerCase().includes(compose.search.toLowerCase())).slice(0, 30) : [];

  return (
    <>
      <PageHeader title="Messages" subtitle="Talk to students, companies and the OJT office." actions={<button className="btn primary" onClick={() => { setErr(''); setCompose({ to: '', subject: '', content: '', search: '' }); }}><Icon name="plus" /> New message</button>} />
      {msgs === null ? <Loading /> : (
        <Card flush>
          <div className="msg-wrap">
            <div className={'conv-list' + (sel ? ' hide' : '')}>
              {convs.length === 0 ? <Empty icon="mail" title="No conversations yet">Start one with “New message”.</Empty> : convs.map((c) => {
                const last = c.items.at(-1);
                return (
                  <button key={c.other} className={'conv' + (sel === c.other ? ' active' : '')} onClick={() => setSel(c.other)}>
                    <Avatar name={name(c.other)} size={40} />
                    <div className="grow"><div className="row between"><span className="nm">{name(c.other)}</span><span className="small lo">{timeAgo(last.sent_at)}</span></div><div className="pv">{last.subject ? last.subject + ' — ' : ''}{last.content}</div></div>
                    {c.unread > 0 && <span className="unread">{c.unread}</span>}
                  </button>
                );
              })}
            </div>
            <div className={'thread' + (!sel ? ' hide' : '')}>
              {!cur ? <Empty icon="mail" title="Select a conversation" /> : (
                <>
                  <div className="thread-head">
                    <button className="btn sm ghost mobile-head" onClick={() => setSel(null)}><Icon name="back" size={16} /></button>
                    <Avatar name={name(cur.other)} size={38} />
                    <div><div className="bold">{name(cur.other)}</div><div className="small muted">{ROLE_LABEL[dir[cur.other]?.role]}</div></div>
                  </div>
                  <div className="thread-body">
                    {cur.items.map((m) => (
                      <div key={m.id} className={'bubble' + (m.sender_id === user.id ? ' me' : '')}>
                        {m.subject && <div className="sub">{m.subject}</div>}
                        <div className="pre">{m.content}</div><div className="tm">{fmtDateTime(m.sent_at)}</div>
                      </div>))}
                    <div ref={end} />
                  </div>
                  {err && !compose && <div style={{ padding: '0 16px' }}><Banner type="error">{err}</Banner></div>}
                  <form className="reply" onSubmit={(e) => { e.preventDefault(); send(cur.other, null, reply, () => setReply('')); }}>
                    <input className="input" placeholder="Write a reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
                    <button className="btn primary" disabled={busy}><Icon name="send" size={16} /> Send</button>
                  </form>
                </>
              )}
            </div>
          </div>
        </Card>
      )}

      {compose && (
        <Modal title="New message" onClose={() => setCompose(null)}
          footer={<><button className="btn ghost" onClick={() => setCompose(null)}>Cancel</button>
            <button className="btn primary" disabled={busy} onClick={() => !compose.to ? setErr('Choose a recipient.') : send(compose.to, compose.subject, compose.content, () => { setSel(compose.to); setCompose(null); })}>{busy ? 'Sending…' : 'Send'}</button></>}>
          {err && <div style={{ marginBottom: 14 }}><Banner type="error">{err}</Banner></div>}
          <Field label="To" required>
            {compose.to ? (
              <div className="row between check" style={{ marginBottom: 0 }}><div className="row"><Avatar name={name(compose.to)} size={30} /><span className="bold">{name(compose.to)}</span></div><button className="btn sm ghost" onClick={() => setCompose({ ...compose, to: '' })}>Change</button></div>
            ) : (<>
              <input className="input" placeholder="Search by name or email" value={compose.search} onChange={(e) => setCompose({ ...compose, search: e.target.value })} />
              <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 8 }}>
                {matches.map((p) => <button key={p.id} className="conv" style={{ padding: '8px 12px' }} onClick={() => setCompose({ ...compose, to: p.id })}><Avatar name={p.display_name} size={28} /><div className="grow"><div className="nm">{p.display_name}</div><div className="small muted">{ROLE_LABEL[p.role]}</div></div></button>)}
                {matches.length === 0 && <div className="small muted" style={{ padding: 12 }}>No matching users.</div>}
              </div></>)}
          </Field>
          <Field label="Subject"><input className="input" value={compose.subject} onChange={(e) => setCompose({ ...compose, subject: e.target.value })} /></Field>
          <Field label="Message" required><textarea className="textarea" value={compose.content} onChange={(e) => setCompose({ ...compose, content: e.target.value })} /></Field>
        </Modal>
      )}
    </>
  );
}
