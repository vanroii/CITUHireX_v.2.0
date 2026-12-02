'use client';
import { useRef, useState } from 'react';
import { supabase, ok } from '@/lib/supabase/client';
import { useData } from '@/lib/useData';
import { useAuth } from '@/lib/auth';
import { Async, Banner, Card, Chip, Empty, Field, Icon, Modal, PageHeader } from '@/components/ui';
import { fmtDateTime } from '@/lib/format';
import { getSettings, openDocument } from '@/lib/storage';

const TYPES = { resume: 'Resume', referral_letter: 'Referral Letter', other: 'Other' };

export default function StudentDocuments() {
  const { user } = useAuth();
  const state = useData(async () => {
    const sb = supabase();
    const [docs, settings] = await Promise.all([
      sb.from('student_documents').select('*').eq('student_id', user.id).order('uploaded_at', { ascending: false }),
      getSettings(),
    ]);
    return { docs: ok(docs), settings };
  }, []);
  const [dlg, setDlg] = useState(null); // {mode:'upload'|'replace', doc?}
  const [del, setDel] = useState(null);
  const [type, setType] = useState('resume');
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef();

  function openDlg(mode, doc) {
    setDlg({ mode, doc });
    setType(doc?.document_type || 'resume');
    setFile(null); setErr('');
  }

  async function upload(settings) {
    setErr('');
    if (!file) return setErr('Please choose a file to upload.');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!settings.allowed_file_types.includes(ext)) return setErr(`Unsupported file type. Allowed: ${settings.allowed_file_types.join(', ').toUpperCase()}.`);
    if (file.size > settings.max_upload_mb * 1048576) return setErr(`File is too large. Maximum size is ${settings.max_upload_mb} MB.`);
    setBusy(true);
    const sb = supabase();
    const safe = file.name.replace(/[^\w.\-]+/g, '_');
    const path = `${user.id}/${Date.now()}_${safe}`;
    const up = await sb.storage.from('documents').upload(path, file, { contentType: file.type || undefined });
    if (up.error) { setBusy(false); return setErr(up.error.message); }
    let res;
    if (dlg.mode === 'replace') {
      res = await sb.from('student_documents').update({ document_type: type, file_name: file.name, storage_path: path, uploaded_at: new Date().toISOString() }).eq('id', dlg.doc.id);
      if (!res.error) await sb.storage.from('documents').remove([dlg.doc.storage_path]);
    } else {
      res = await sb.from('student_documents').insert({ student_id: user.id, document_type: type, file_name: file.name, storage_path: path });
    }
    setBusy(false);
    if (res.error) { await sb.storage.from('documents').remove([path]); return setErr(res.error.message); }
    setDlg(null);
    state.reload();
  }

  async function remove() {
    setBusy(true);
    const sb = supabase();
    const r = await sb.from('student_documents').delete().eq('id', del.id);
    if (!r.error) await sb.storage.from('documents').remove([del.storage_path]);
    setBusy(false);
    if (r.error) return alert(r.error.message);
    setDel(null);
    state.reload();
  }

  return (
    <>
      <PageHeader title="My Documents" subtitle="Upload your resume and referral letter to attach to applications." actions={<button className="btn primary" onClick={() => openDlg('upload')}><Icon name="upload" /> Upload document</button>} />
      <Async state={state}>{({ docs, settings }) => (
        <div className="col" style={{ gap: 16 }}>
          {!docs.some((d) => d.document_type === 'resume') && <Banner type="warn" title="Resume required">You need a resume on file before you can submit any application.</Banner>}
          <Card flush>
            {docs.length === 0 ? <Empty icon="folder" title="No documents yet" action={<button className="btn primary" onClick={() => openDlg('upload')}>Upload your first document</button>}>Accepted formats: {settings.allowed_file_types.join(', ').toUpperCase()} · up to {settings.max_upload_mb} MB.</Empty> : (
              <div className="table-wrap"><table className="table">
                <thead><tr><th>File name</th><th>Type</th><th>Uploaded</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
                <tbody>{docs.map((d) => (
                  <tr key={d.id}>
                    <td><div className="row"><Icon name="file" color="var(--maroon)" /><span className="bold">{d.file_name}</span></div></td>
                    <td><Chip color={d.document_type === 'resume' ? 'maroon' : 'gray'}>{TYPES[d.document_type]}</Chip></td>
                    <td className="muted">{fmtDateTime(d.uploaded_at)}</td>
                    <td><div className="row" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn sm ghost" onClick={() => openDocument(d.storage_path)}><Icon name="eye" size={15} /> View</button>
                      <button className="btn sm ghost" onClick={() => openDlg('replace', d)}><Icon name="upload" size={15} /> Replace</button>
                      <button className="btn sm ghost" style={{ color: 'var(--red)' }} onClick={() => setDel(d)}><Icon name="trash" size={15} /></button>
                    </div></td>
                  </tr>))}
                </tbody></table></div>
            )}
          </Card>

          {dlg && (
            <Modal title={dlg.mode === 'replace' ? 'Replace document' : 'Upload document'} onClose={() => setDlg(null)}
              footer={<><button className="btn ghost" onClick={() => setDlg(null)}>Cancel</button><button className="btn primary" disabled={busy} onClick={() => upload(settings)}>{busy ? 'Uploading…' : 'Upload'}</button></>}>
              {err && <div style={{ marginBottom: 14 }}><Banner type="error">{err}</Banner></div>}
              <Field label="Document type" required>
                <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
                  {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="File" required hint={`Allowed: ${settings.allowed_file_types.join(', ').toUpperCase()} · Max ${settings.max_upload_mb} MB`}>
                <input ref={input} type="file" className="input" accept={settings.allowed_file_types.map((x) => '.' + x).join(',')} onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Field>
            </Modal>
          )}
          {del && (
            <Modal title="Delete document?" onClose={() => setDel(null)}
              footer={<><button className="btn ghost" onClick={() => setDel(null)}>Cancel</button><button className="btn danger" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete'}</button></>}>
              <p><b>{del.file_name}</b> will be permanently removed. If it was attached to an application, it will no longer be visible to the company.</p>
            </Modal>
          )}
        </div>
      )}</Async>
    </>
  );
}
