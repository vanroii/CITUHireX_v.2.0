'use client';
import Link from 'next/link';
import { Icon, Avatar } from '@/components/ui';
import { ROLE_LABEL } from '@/lib/format';
import './Sidebar.css';

const NAV_ICON = { home: 'grid', mail: 'chat' };

/** Independent collapsible icon-rail sidebar that slides out on hover/focus. */
export default function Sidebar({ items, role, name, unread, open, onClose, onLogout, active }) {
  return (
    <>
      <div className={'drawer-bg' + (open ? ' open' : '')} onClick={onClose} />
      <aside className={'sidebar' + (open ? ' open' : '')}>
        <div className="sidebar-nav">
          <div className="grp">{ROLE_LABEL[role]}</div>
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              title={it.label}
              className={'nav-item' + (active(it.href) ? ' active' : '')}
              onClick={onClose}
            >
              <Icon name={NAV_ICON[it.icon] || it.icon} />
              <span className="nav-label">{it.label}</span>
              {it.badge === 'notif' && unread > 0 && (
                <>
                  <span className="nav-dot" aria-hidden="true" />
                  <span className="cnt">{unread}</span>
                </>
              )}
            </Link>
          ))}
        </div>
        <div className="sidebar-foot">
          <div className="userbox">
            <Avatar name={name} size={32} />
            <div className="tx">
              <div className="nm">{name}</div>
              <div className="rl">{ROLE_LABEL[role]}</div>
            </div>
          </div>
          <button className="logout" onClick={onLogout} title="Log out">
            <Icon name="logout" size={15} />
            <span className="logout-label">Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
