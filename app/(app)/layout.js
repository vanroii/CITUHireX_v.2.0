'use client';
import { Suspense, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { AuthContext } from '@/lib/auth';
import Shell from '@/components/Shell';
import { Loading } from '@/components/ui';

export default function AppLayout({ children }) {
  const router = useRouter();
  const [state, setState] = useState({ user: null, profile: null, name: '' });
  const [ready, setReady] = useState(false);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    const sb = supabase();
    const { data: auth } = await sb.auth.getUser();
    if (!auth?.user) { router.replace('/login'); return; }
    const { data: u } = await sb.from('users').select('*').eq('id', auth.user.id).single();
    if (!u) { router.replace('/login'); return; }
    let profile = null;
    if (u.role === 'student') profile = (await sb.from('student_profiles').select('*').eq('user_id', u.id).single()).data;
    if (u.role === 'company') profile = (await sb.from('company_profiles').select('*').eq('user_id', u.id).single()).data;
    const name = profile?.full_name || profile?.company_name || (u.role === 'admin' ? 'System Administrator' : u.role === 'coordinator' ? 'OJT Coordinator' : u.email);
    setState({ user: u, profile, name });
    setReady(true);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  // unread notification badge, kept live with Realtime (FR-11)
  useEffect(() => {
    if (!state.user) return;
    const sb = supabase();
    const uid = state.user.id;
    const count = async () => {
      const { count: c } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('is_read', false);
      setUnread(c || 0);
    };
    count();
    const ch = sb.channel('notif-' + uid)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + uid }, count)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [state.user]);

  async function logout() {
    await supabase().auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  if (!ready) return <div style={{ paddingTop: 120 }}><Loading /></div>;
  return (
    <AuthContext.Provider value={{ ...state, refresh: load, unread, setUnread }}>
      <Shell onLogout={logout}><Suspense fallback={<Loading />}>{children}</Suspense></Shell>
    </AuthContext.Provider>
  );
}
