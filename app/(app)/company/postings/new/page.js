'use client';
import { useAuth } from '@/lib/auth';
import { PageHeader } from '@/components/ui';
import PostingForm from '@/components/PostingForm';

export default function NewPosting() {
  const { user, profile } = useAuth();
  return (
    <>
      <PageHeader crumbs={[{ label: 'My Postings', href: '/company/postings' }, { label: 'New posting' }]} title="Create OJT posting" subtitle="Save as a draft or submit for coordinator approval." />
      <PostingForm companyId={user.id} verified={profile?.verification_status === 'verified'} />
    </>
  );
}
