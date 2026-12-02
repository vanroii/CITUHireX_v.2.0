'use client';
import { useParams } from 'next/navigation';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Banner, PageHeader } from '@/components/ui';
import PostingForm from '@/components/PostingForm';

export default function EditPosting() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const state = useData(async () => ok(await supabase().from('ojt_postings').select('*').eq('id', id).eq('company_id', user.id).maybeSingle()), [id]);
  return (
    <Async state={state}>{(p) => {
      if (!p) return <Banner type="error" title="Posting not found" />;
      const editable = ['draft', 'declined'].includes(p.status);
      return (
        <>
          <PageHeader crumbs={[{ label: 'My Postings', href: '/company/postings' }, { label: 'Edit posting' }]} title="Edit OJT posting" subtitle={p.title} />
          {p.status === 'declined' && <div style={{ marginBottom: 16 }}><Banner type="error" title="This posting was declined">{p.remarks || 'No remarks provided.'} Update it and resubmit for approval.</Banner></div>}
          {!editable ? <Banner type="warn" title="Posting can’t be edited">Only draft or declined postings can be edited.</Banner> :
            <PostingForm posting={p} companyId={user.id} verified={profile?.verification_status === 'verified'} />}
        </>
      );
    }}</Async>
  );
}
