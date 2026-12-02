'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui';
import Sidebar from '@/components/Sidebar';
import { NAV } from '@/lib/nav';
import { useAuth } from '@/lib/auth';

export default function Shell({ children, onLogout }) {
  const { user, name, unread } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const role = user?.role;
  const items = NAV[role] || [];
  const active = (h) => path === h || path.startsWith(h + '/');
  const home = items[0]?.href || '/';
  const account = role === 'student' ? '/student/profile' : role === 'company' ? '/company/profile' : null;

  return (
    <>
      <header className="topbar">
        <div className="row">
          <button className="icon-btn mobile-head" onClick={() => setOpen(!open)} aria-label="Menu"><Icon name="menu" /></button>
          <Link href={home} className="brand">
            <img src="/citu-seal.png" alt="CIT-U seal" className="brand-mark" />CITUHireX
          </Link>
        </div>
        <div className="top-right">
          <Link href="/notifications" className="bell-pill bellwrap" aria-label="Notifications">
            <Icon name="bell" size={16} />
            {unread > 0 && <span className="badge-dot">{unread > 99 ? '99+' : unread}</span>}
          </Link>
        </div>
      </header>

      <Sidebar
        items={items}
        role={role}
        name={name}
        unread={unread}
        open={open}
        onClose={() => setOpen(false)}
        onLogout={onLogout}
        active={active}
      />

      <main className="main"><div className="page">{children}</div></main>

      <nav className="bottom-nav">
        <Link href={home} className={active(home) ? 'active' : ''}><Icon name="grid" size={22} />Home</Link>
        <Link href="/messages" className={active('/messages') ? 'active' : ''}><Icon name="chat" size={22} />Messages</Link>
        <Link href="/notifications" className={active('/notifications') ? 'active' : ''}>
          <Icon name="bell" size={22} />Alerts{unread > 0 && <span className="bd">{unread}</span>}
        </Link>
        {account ? (
          <Link href={account} className={active(account) ? 'active' : ''}><Icon name="user" size={22} />Account</Link>
        ) : (
          <button onClick={() => setOpen(true)}><Icon name="user" size={22} />Account</button>
        )}
      </nav>
    </>
  );
}
