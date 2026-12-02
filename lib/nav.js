const shared = [
  { href: '/messages', label: 'Messages', icon: 'mail' },
  { href: '/notifications', label: 'Notifications', icon: 'bell', badge: 'notif' },
];
export const NAV = {
  student: [
    { href: '/student/dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/student/postings', label: 'Browse Postings', icon: 'search' },
    { href: '/student/applications', label: 'My Applications', icon: 'file' },
    { href: '/student/documents', label: 'My Documents', icon: 'folder' },
    ...shared,
    { href: '/student/profile', label: 'My Profile', icon: 'user' },
  ],
  company: [
    { href: '/company/dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/company/profile', label: 'Company Profile', icon: 'building' },
    { href: '/company/postings', label: 'My Postings', icon: 'briefcase' },
    { href: '/company/applications', label: 'Applications', icon: 'file' },
    ...shared,
  ],
  coordinator: [
    { href: '/coordinator/dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/coordinator/companies', label: 'Company Verification', icon: 'shield' },
    { href: '/coordinator/postings', label: 'Posting Approval', icon: 'check' },
    { href: '/coordinator/records', label: 'Monitor Records', icon: 'list' },
    { href: '/coordinator/reports', label: 'Reports & Analytics', icon: 'chart' },
    ...shared,
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/admin/users', label: 'User Accounts', icon: 'users' },
    { href: '/admin/settings', label: 'System Settings', icon: 'settings' },
    { href: '/admin/activity', label: 'System Activity', icon: 'activity' },
    ...shared,
  ],
};
// where each notification type leads (FR-11)
export function notifLink(n) {
  switch (n.type) {
    case 'application_status': return '/student/applications/' + n.reference_id;
    case 'new_application': return '/company/applications/' + n.reference_id;
    case 'posting_decision': return '/company/postings';
    case 'company_verification': return '/company/profile';
    default: return '/messages';
  }
}
