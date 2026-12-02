'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Banner, Card, Chip, Icon, PageHeader } from '@/components/ui';
import { fmtDate, isPast } from '@/lib/format';

export default function PostingDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const state = useData(async () => {
    const sb = supabase();
    const [p, a] = await Promise.all([
      sb.from('ojt_postings').select('*,company_profiles(company_name,address,industry,contact_person)').eq('id', id).maybeSingle(),
      sb.from('applications').select('id').eq('posting_id', id).eq('student_id', user.id).maybeSingle(),
    ]);
    return { p: ok(p), app: ok(a) };
  }, [id]);

  return (
    <Async state={state}>{({ p, app }) => {
      if (!p) return <Banner type="error" title="Posting not found">This posting is unavailable or no longer open.</Banner>;
      const closed = !p.is_active || isPast(p.deadline) || p.status !== 'approved';
      const co = p.company_profiles || {};
      return (
        <>
          <PageHeader crumbs={[{ label: 'Browse Postings', href: '/student/postings' }, { label: p.title }]} title={p.title} subtitle={co.company_name}
            actions={app ? <Link className="btn ghost" href={`/student/applications/${app.id}`}>View my application</Link> :
              closed ? <button className="btn primary" disabled>Applications closed</button> : <Link className="btn primary" href={`/student/postings/${p.id}/apply`}>Apply now</Link>} />
          <div className="col" style={{ gap: 16 }}>
            {app && <Banner type="info" title="Already applied">You have already submitted an application to this posting (one application per posting).</Banner>}
            {closed && !app && <Banner type="warn" title="This posting is closed">The deadline has passed or the company is no longer accepting applications.</Banner>}
            <div className="split">
              <Card>
                <h3 style={{ marginBottom: 8 }}>Description</h3>
                <p className="pre muted">{p.description || 'No description provided.'}</p>
                <h3 style={{ margin: '20px 0 8px' }}>Requirements</h3>
                <p className="pre muted">{p.requirements || 'None specified.'}</p>
              </Card>
              <div className="col">
                <Card>
                  <h3 style={{ marginBottom: 12 }}>Posting details</h3>
                  <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
                    <dt>Location</dt><dd>{p.work_location}</dd>
                    <dt>Slots</dt><dd>{p.slots}</dd>
                    <dt>Deadline</dt><dd>{p.deadline ? fmtDate(p.deadline) : 'None'}</dd>
                    <dt>Status</dt><dd><Chip color={closed ? 'gray' : 'green'}>{closed ? 'Closed' : 'Open'}</Chip></dd>
                  </dl>
                </Card>
                <Card>
                  <h3 style={{ marginBottom: 12 }}>About the company</h3>
                  <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
                    <dt>Company</dt><dd>{co.company_name}</dd>
                    <dt>Industry</dt><dd>{co.industry || '—'}</dd>
                    <dt>Address</dt><dd>{co.address || '—'}</dd>
                    <dt>Contact</dt><dd>{co.contact_person || '—'}</dd>
                  </dl>
                  <Link className="btn ghost sm mt12" href={`/messages?to=${p.company_id}&subject=${encodeURIComponent('Inquiry: ' + p.title)}`}><Icon name="mail" size={15} /> Message company</Link>
                </Card>
              </div>
            </div>
          </div>
        </>
      );
    }}</Async>
  );
}
