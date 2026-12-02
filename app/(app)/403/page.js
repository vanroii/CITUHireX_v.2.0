'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { PageHeader } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { NAV } from '@/lib/nav';

export default function Forbidden() {
  const { user } = useAuth();
  const router = useRouter();
  const home = NAV[user?.role]?.[0]?.href || '/login';
  async function logout() {
    await supabase().auth.signOut();
    router.replace('/login');
    router.refresh();
  }
  return (
    <>
      <PageHeader title="Access Restricted" />
      <div className="card forbid">
        <div style={{ maxWidth: 560 }}>
          <div className="big center-big">403</div>
          <h2>You do not have permission to view this page</h2>
          <p className="muted small">This area is limited to another role. Protected records and functions are only available to authorized users.</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
            <Link href={home} className="btn primary sm">Back to my dashboard</Link>
            <button className="btn ghost sm" onClick={logout}>Log out</button>
          </div>
        </div>
      </div>
    </>
  );
}
