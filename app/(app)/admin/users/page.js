'use client';
import { useState } from 'react';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Avatar, Banner, Card, Chip, Empty, Field, Icon, Modal, PageHeader, StatusChip } from '@/components/ui';
import { fmtDate, ROLE_LABEL } from '@/lib/format';

export default function UserAccounts() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const state = useData(async () => ok(await supabase().from('directory_all').select('*').order('created_at', { ascending: false })), []);

  async function save() {
    setBusy(true); setErr('');
    const { error } = await supabase().from('users').update({ role: edit.role, account_status: edit.account_status }).eq('id', edit.id);
    setBusy(false);
    if (error) return setErr(error.message);
    setEdit(null);
    state.reload();
  }

  return (
    <>
      <PageHeader title="User Accounts" subtitle="Change roles and activate or deactivate accounts." />
      <Card style={{ marginBottom: 16 }}>
        <div className="row wrap">
          <div className="search"><Icon name="search" size={16} /><input className="input" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="select" style={{ width: 190 }} value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="select" style={{ width: 160 }} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
      </Card>
      <Async state={state}>{(users) => {
        const t = q.trim().toLowerCase();
        const list = users.filter((u) => (!role || u.role === role) && (!status || u.account_status === status) && (!t || (u.display_name + ' ' + u.email).toLowerCase().includes(t)));
        return (
          <Card flush>
            {list.length === 0 ? <Empty icon="users" title="No users found" /> : (
              <div className="table-wrap"><table className="table">
                <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
                <tbody>{list.map((u) => (
                  <tr key={u.id}>
                    <td><div className="row"><Avatar name={u.display_name} size={34} /><div><div className="bold">{u.display_name}</div><div className="small muted">{u.email}</div></div></div></td>
                    <td><Chip color="maroon">{ROLE_LABEL[u.role]}</Chip></td><td><StatusChip status={u.account_status} /></td><td>{fmtDate(u.created_at)}</td>
                    <td style={{ textAlign: 'right' }}><button className="btn sm ghost" onClick={() => { setErr(''); setEdit({ ...u }); }}><Icon name="edit" size={15} /> Edit</button></td>
                  </tr>))}</tbody></table></div>
            )}
            {edit && (
              <Modal title="Edit account" onClose={() => setEdit(null)} footer={<><button className="btn ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
                {err && <div style={{ marginBottom: 14 }}><Banner type="error">{err}</Banner></div>}
                <div className="row" style={{ marginBottom: 16 }}><Avatar name={edit.display_name} size={44} /><div><div className="bold">{edit.display_name}</div><div className="small muted">{edit.email}</div></div></div>
                {edit.id === me.id && <div style={{ marginBottom: 14 }}><Banner type="warn">You cannot change your own role or status.</Banner></div>}
                <Field label="Role"><select className="select" disabled={edit.id === me.id} value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <Field label="Account status"><select className="select" disabled={edit.id === me.id} value={edit.account_status} onChange={(e) => setEdit({ ...edit, account_status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
              </Modal>
            )}
          </Card>
        );
      }}</Async>
    </>
  );
}
