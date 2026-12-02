import { supabase } from '@/lib/supabase/client';

export async function openDocument(path) {
  const w = window.open('', '_blank');
  const { data, error } = await supabase().storage.from('documents').createSignedUrl(path, 120);
  if (error || !data?.signedUrl) {
    if (w) w.close();
    alert('Unable to open this file: ' + (error?.message || 'unknown error'));
    return;
  }
  if (w) w.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
}

export async function getSettings() {
  const { data } = await supabase().from('system_settings').select('*');
  const s = {};
  (data || []).forEach((r) => { s[r.setting_key] = r.setting_value; });
  return {
    platform_name: s.platform_name || 'CITUHireX',
    support_email: s.support_email || '',
    allow_registrations: s.allow_registrations !== 'false',
    session_timeout: Number(s.session_timeout || 30),
    max_upload_mb: Number(s.max_upload_mb || 5),
    allowed_file_types: (s.allowed_file_types || 'pdf,doc,docx').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean),
  };
}
