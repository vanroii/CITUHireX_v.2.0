export function fmtDate(d) {
  if (!d) return '—';
  const x = new Date(d.length === 10 ? d + 'T00:00:00' : d);
  return x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export function fmtDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export function timeAgo(d) {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 604800) return Math.floor(s / 86400) + 'd ago';
  return fmtDate(d);
}
export function initials(name) {
  if (!name) return '?';
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '?';
}
export function isPast(deadline) {
  if (!deadline) return false;
  const d = new Date(deadline + 'T23:59:59');
  return d.getTime() < Date.now();
}
export function fmtSize(b) {
  if (!b && b !== 0) return '';
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b / 1024).toFixed(0) + ' KB';
  return (b / 1048576).toFixed(1) + ' MB';
}

export const ROLE_LABEL = { student: 'Student', company: 'Company', coordinator: 'OJT Coordinator', admin: 'Administrator' };

export const STATUS = {
  // applications
  submitted: ['Submitted', 'blue'], under_review: ['Under Review', 'amber'], accepted: ['Accepted', 'green'], rejected: ['Rejected', 'red'],
  // postings
  draft: ['Draft', 'gray'], pending: ['Pending Approval', 'amber'], approved: ['Approved', 'green'], declined: ['Declined', 'red'], closed: ['Closed', 'gray'],
  // company verification
  verified: ['Verified', 'green'],
  // accounts
  active: ['Active', 'green'], inactive: ['Inactive', 'gray'],
};
export function companyStatus(s) {
  return s === 'pending' ? ['Pending', 'amber'] : STATUS[s] || [s, 'gray'];
}
