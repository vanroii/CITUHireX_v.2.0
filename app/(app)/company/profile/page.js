'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth';
import { Banner, Card, Field, PageHeader, StatusChip } from '@/components/ui';

export default function CompanyProfile() {
  const { user, profile, refresh } = useAuth();
  const [f, setF] = useState({ company_name: profile?.company_name || '', address: profile?.address || '', contact_person: profile?.contact_person || '', industry: profile?.industry || '', contact_no: profile?.contact_no || '' });
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const v = profile?.verification_status;

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    const er = {};
    ['company_name', 'address', 'contact_person', 'contact_no'].forEach((k) => { if (!f[k].trim()) er[k] = 'This field is required.'; });
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const { error } = await supabase().from('company_profiles').update({
      company_name: f.company_name.trim(), address: f.address.trim(), contact_person: f.contact_person.trim(), industry: f.industry.trim(), contact_no: f.contact_no.trim(),
    }).eq('user_id', user.id);
    setBusy(false);
    if (error) return setMsg({ type: 'error', text: error.message });
    setMsg({ type: 'success', text: v === 'rejected' ? 'Profile updated and resubmitted for verification.' : 'Company profile updated.' });
    refresh();
  }

  return (
    <>
      <PageHeader title="Company Profile" subtitle="Your company details and verification status." actions={<StatusChip kind="company" status={v} />} />
      <div className="col" style={{ gap: 16 }}>
        {v === 'verified' && <Banner type="success" title="Verified">Your company is verified. You can create and submit OJT postings.</Banner>}
        {v === 'pending' && <Banner type="warn" title="Pending verification">An OJT Coordinator has not reviewed your company yet. Postings stay locked until you are verified.</Banner>}
        {v === 'rejected' && <Banner type="error" title="Verification rejected">{profile?.verification_remarks || 'No remarks provided.'}<br />Correct your details below and save to resubmit for verification.</Banner>}
        <form onSubmit={save} noValidate>
          <Card>
            {msg && <div style={{ marginBottom: 16 }}><Banner type={msg.type} title={msg.type === 'success' ? 'Saved' : 'Could not save'}>{msg.text}</Banner></div>}
            <div className="form-grid">
              <Field label="Company name" required error={errs.company_name}><input className={'input' + (errs.company_name ? ' bad' : '')} value={f.company_name} onChange={set('company_name')} /></Field>
              <Field label="Industry"><input className="input" value={f.industry} onChange={set('industry')} /></Field>
              <Field label="Address" required error={errs.address} className="full"><input className={'input' + (errs.address ? ' bad' : '')} value={f.address} onChange={set('address')} /></Field>
              <Field label="Contact person" required error={errs.contact_person}><input className={'input' + (errs.contact_person ? ' bad' : '')} value={f.contact_person} onChange={set('contact_person')} /></Field>
              <Field label="Contact number" required error={errs.contact_no}><input className={'input' + (errs.contact_no ? ' bad' : '')} value={f.contact_no} onChange={set('contact_no')} /></Field>
              <Field label="Login email" hint="Used to sign in; cannot be changed here."><input className="input" value={user.email} disabled /></Field>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : v === 'rejected' ? 'Save & resubmit' : 'Save changes'}</button></div>
          </Card>
        </form>
      </div>
    </>
  );
}
