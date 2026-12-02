-- =====================================================================
-- CITUHireX - OJT Platform : database schema, security and automation
-- Run this whole file once in Supabase > SQL Editor.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- TABLES ----------
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'student' check (role in ('student','company','coordinator','admin')),
  account_status text not null default 'active' check (account_status in ('active','inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.student_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  full_name text,
  program text,
  year_level text,
  skills text,
  contact_no text,
  preferred_location text,
  updated_at timestamptz not null default now()
);

create table if not exists public.company_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  company_name text,
  address text,
  contact_person text,
  industry text,
  contact_no text,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  verification_remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ojt_postings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.company_profiles(user_id) on delete cascade,
  title text not null,
  description text,
  requirements text,
  work_location text not null,
  slots int not null default 1 check (slots > 0),
  deadline date,
  status text not null default 'draft' check (status in ('draft','pending','approved','declined','closed')),
  remarks text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  posting_id uuid not null references public.ojt_postings(id) on delete cascade,
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  status text not null default 'submitted' check (status in ('submitted','under_review','accepted','rejected')),
  remarks text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint one_application_per_posting unique (posting_id, student_id)   -- BR-04
);

create table if not exists public.student_documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.student_profiles(user_id) on delete cascade,
  document_type text not null check (document_type in ('resume','referral_letter','other')),
  file_name text not null,
  storage_path text not null,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.application_documents (
  application_id uuid not null references public.applications(id) on delete cascade,
  document_id uuid not null references public.student_documents(id) on delete cascade,
  attached_at timestamptz not null default now(),
  primary key (application_id, document_id)
);

create table if not exists public.approval_decisions (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('company','posting')),
  target_id uuid not null,
  decided_by uuid references public.users(id) on delete set null,
  decision text not null check (decision in ('verified','rejected','approved','declined')),
  remarks text,
  decided_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.users(id) on delete cascade,
  recipient_id uuid not null references public.users(id) on delete cascade,
  subject text,
  content text not null,
  sent_at timestamptz not null default now(),
  is_read boolean not null default false
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null check (type in ('message','application_status','posting_decision','new_application','company_verification')),
  reference_id uuid,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.system_settings (
  setting_key text primary key,
  setting_value text,
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.users(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_postings_company on public.ojt_postings(company_id);
create index if not exists idx_postings_status on public.ojt_postings(status);
create index if not exists idx_apps_posting on public.applications(posting_id);
create index if not exists idx_apps_student on public.applications(student_id);
create index if not exists idx_msgs_recipient on public.messages(recipient_id);
create index if not exists idx_msgs_sender on public.messages(sender_id);
create index if not exists idx_notif_user on public.notifications(user_id);
create index if not exists idx_logs_created on public.activity_logs(created_at desc);

-- ---------- HELPER FUNCTIONS ----------
create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.users where id = auth.uid() and account_status = 'active' $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.app_role() in ('coordinator','admin'), false) $$;

create or replace function public.company_is_verified(uid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.company_profiles where user_id = uid and verification_status = 'verified') $$;

create or replace function public.company_has_applicant(student uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.applications a join public.ojt_postings p on p.id = a.posting_id
                  where a.student_id = student and p.company_id = auth.uid()) $$;

create or replace function public.company_owns_application(app uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.applications a join public.ojt_postings p on p.id = a.posting_id
                  where a.id = app and p.company_id = auth.uid()) $$;

create or replace function public.company_can_see_document(doc uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.application_documents ad
                  join public.applications a on a.id = ad.application_id
                  join public.ojt_postings p on p.id = a.posting_id
                  where ad.document_id = doc and p.company_id = auth.uid()) $$;

create or replace function public.company_can_see_path(path text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.student_documents d
                  join public.application_documents ad on ad.document_id = d.id
                  join public.applications a on a.id = ad.application_id
                  join public.ojt_postings p on p.id = a.posting_id
                  where d.storage_path = path and p.company_id = auth.uid()) $$;

-- Directory view used by messaging / notifications to show names (no private details).
create or replace view public.directory as
  select u.id, u.role, u.email,
         coalesce(sp.full_name, cp.company_name, u.email) as display_name
  from public.users u
  left join public.student_profiles sp on sp.user_id = u.id
  left join public.company_profiles cp on cp.user_id = u.id
  where u.account_status = 'active';
grant select on public.directory to authenticated;


-- Admin-only directory (all accounts incl. inactive, with created_at) for User Accounts / Activity pages
create or replace view public.directory_all with (security_invoker = false) as
  select u.id, u.role, u.email, u.account_status, u.created_at,
         coalesce(sp.full_name, cp.company_name,
           case u.role when 'admin' then 'System Administrator' when 'coordinator' then 'OJT Coordinator' else u.email end) as display_name
  from public.users u
  left join public.student_profiles sp on sp.user_id = u.id
  left join public.company_profiles cp on cp.user_id = u.id
  where public.app_role() = 'admin';
grant select on public.directory_all to authenticated;

-- ---------- NEW USER (registration) ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
declare r text := coalesce(new.raw_user_meta_data->>'role', 'student');
begin
  if r not in ('student','company') then r := 'student'; end if;   -- coordinators/admins are created by the administrator
  insert into public.users (id, email, role) values (new.id, new.email, r);
  if r = 'student' then
    insert into public.student_profiles (user_id, full_name, program, year_level, skills, contact_no)
    values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'program',
            new.raw_user_meta_data->>'year_level', new.raw_user_meta_data->>'skills', new.raw_user_meta_data->>'contact_no');
  else
    insert into public.company_profiles (user_id, company_name, address, contact_person, industry, contact_no)
    values (new.id, new.raw_user_meta_data->>'company_name', new.raw_user_meta_data->>'address',
            new.raw_user_meta_data->>'contact_person', new.raw_user_meta_data->>'industry', new.raw_user_meta_data->>'contact_no');
  end if;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- ACTIVITY LOG + NOTIFICATION HELPERS ----------
create or replace function public.log_activity(p_action text, p_target_type text default null, p_target_id text default null)
returns void language plpgsql security definer set search_path = public as
$$ begin insert into public.activity_logs (actor_id, action, target_type, target_id) values (auth.uid(), p_action, p_target_type, p_target_id); end; $$;

create or replace function public.notify(p_user uuid, p_type text, p_ref uuid, p_msg text)
returns void language plpgsql security definer set search_path = public as
$$ begin insert into public.notifications (user_id, type, reference_id, message) values (p_user, p_type, p_ref, p_msg); end; $$;

-- ---------- GUARD TRIGGERS (business rules) ----------
create or replace function public.guard_company_update() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  new.updated_at := now();
  if not public.is_staff() then
    -- companies cannot verify themselves
    new.verification_remarks := old.verification_remarks;
    if old.verification_status = 'rejected' then
      new.verification_status := 'pending';   -- resubmitted for review
    else
      new.verification_status := old.verification_status;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_company on public.company_profiles;
create trigger trg_guard_company before update on public.company_profiles
  for each row execute function public.guard_company_update();

create or replace function public.guard_posting() returns trigger
language plpgsql security definer set search_path = public as
$$
declare r text := public.app_role();
begin
  if tg_op = 'INSERT' then
    if r = 'company' then
      if new.company_id <> auth.uid() then raise exception 'You can only create postings for your own company.'; end if;
      if not public.company_is_verified(auth.uid()) then raise exception 'Only verified companies can create postings.'; end if;  -- BR-02
      if new.status not in ('draft','pending') then raise exception 'A new posting must be a draft or submitted for approval.'; end if;
    end if;
    return new;
  end if;
  new.updated_at := now();
  if r = 'company' then
    if old.company_id <> auth.uid() then raise exception 'Not your posting.'; end if;
    if old.status in ('draft','declined') then
      if new.status not in ('draft','pending') then raise exception 'Invalid status change.'; end if;
      if new.status = 'pending' and not public.company_is_verified(auth.uid()) then raise exception 'Only verified companies can submit postings.'; end if;
      if new.status = 'pending' then new.remarks := null; end if;
    elsif old.status = 'approved' then
      if new.status not in ('approved','closed') then raise exception 'Invalid status change.'; end if;
      -- approved content is frozen; only closing is allowed
      new.title := old.title; new.description := old.description; new.requirements := old.requirements;
      new.work_location := old.work_location; new.slots := old.slots; new.deadline := old.deadline; new.remarks := old.remarks;
    else
      raise exception 'This posting can no longer be edited (status: %).', old.status;
    end if;
  elsif r = 'coordinator' then
    if old.status <> 'pending' or new.status not in ('approved','declined') then raise exception 'Only pending postings can be approved or declined.'; end if;  -- BR-05
  elsif r <> 'admin' then
    raise exception 'Not allowed.';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_posting on public.ojt_postings;
create trigger trg_guard_posting before insert or update on public.ojt_postings
  for each row execute function public.guard_posting();

create or replace function public.guard_application_update() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  -- only status and remarks may change
  new.posting_id := old.posting_id; new.student_id := old.student_id; new.submitted_at := old.submitted_at;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists trg_guard_application on public.applications;
create trigger trg_guard_application before update on public.applications
  for each row execute function public.guard_application_update();

create or replace function public.guard_user_update() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if public.app_role() <> 'admin' then raise exception 'Only administrators can change accounts.'; end if;
  if old.id = auth.uid() and (new.role <> old.role or new.account_status <> old.account_status) then
    raise exception 'You cannot change your own role or status.';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_user on public.users;
create trigger trg_guard_user before update on public.users
  for each row execute function public.guard_user_update();

-- ---------- NOTIFICATION + ACTIVITY TRIGGERS (FR-11) ----------
create or replace function public.after_application_insert() returns trigger
language plpgsql security definer set search_path = public as
$$
declare p record;
begin
  select * into p from public.ojt_postings where id = new.posting_id;
  perform public.notify(p.company_id, 'new_application', new.id, 'New application received for "' || p.title || '".');
  insert into public.activity_logs (actor_id, action, target_type, target_id) values (new.student_id, 'Application submitted', 'application', new.id::text);
  return new;
end;
$$;
drop trigger if exists trg_app_insert on public.applications;
create trigger trg_app_insert after insert on public.applications for each row execute function public.after_application_insert();

create or replace function public.after_application_update() returns trigger
language plpgsql security definer set search_path = public as
$$
declare p record; lbl text;
begin
  if new.status is distinct from old.status then
    select * into p from public.ojt_postings where id = new.posting_id;
    lbl := case new.status when 'under_review' then 'Under Review' when 'accepted' then 'Accepted' when 'rejected' then 'Rejected' else 'Submitted' end;
    perform public.notify(new.student_id, 'application_status', new.id, 'Your application for "' || p.title || '" is now ' || lbl || '.');
    insert into public.activity_logs (actor_id, action, target_type, target_id) values (auth.uid(), 'Application status changed to ' || lbl, 'application', new.id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_app_update on public.applications;
create trigger trg_app_update after update on public.applications for each row execute function public.after_application_update();

create or replace function public.after_posting_update() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if new.status is distinct from old.status and new.status in ('approved','declined') then
    perform public.notify(new.company_id, 'posting_decision', new.id,
      'Your posting "' || new.title || '" was ' || new.status || '.' || coalesce(' Remarks: ' || new.remarks, ''));
  end if;
  if new.status is distinct from old.status then
    insert into public.activity_logs (actor_id, action, target_type, target_id) values (auth.uid(), 'Posting status changed to ' || new.status, 'posting', new.id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_posting_update on public.ojt_postings;
create trigger trg_posting_update after update on public.ojt_postings for each row execute function public.after_posting_update();

create or replace function public.after_company_update() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if new.verification_status is distinct from old.verification_status then
    if new.verification_status in ('verified','rejected') then
      perform public.notify(new.user_id, 'company_verification', new.user_id,
        'Your company registration was ' || new.verification_status || '.' || coalesce(' Remarks: ' || new.verification_remarks, ''));
    end if;
    insert into public.activity_logs (actor_id, action, target_type, target_id) values (auth.uid(), 'Company ' || new.verification_status, 'company', new.user_id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_company_update on public.company_profiles;
create trigger trg_company_update after update on public.company_profiles for each row execute function public.after_company_update();

create or replace function public.after_message_insert() returns trigger
language plpgsql security definer set search_path = public as
$$
declare nm text;
begin
  select display_name into nm from public.directory where id = new.sender_id;
  perform public.notify(new.recipient_id, 'message', new.id, 'New message from ' || coalesce(nm, 'a user') || coalesce(': ' || new.subject, '') );
  return new;
end;
$$;
drop trigger if exists trg_message_insert on public.messages;
create trigger trg_message_insert after insert on public.messages for each row execute function public.after_message_insert();

create or replace function public.after_user_update() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if new.account_status is distinct from old.account_status then
    insert into public.activity_logs (actor_id, action, target_type, target_id) values (auth.uid(), 'Account ' || new.account_status, 'user', new.id::text);
  end if;
  if new.role is distinct from old.role then
    insert into public.activity_logs (actor_id, action, target_type, target_id) values (auth.uid(), 'Role changed to ' || new.role, 'user', new.id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_user_update on public.users;
create trigger trg_user_update after update on public.users for each row execute function public.after_user_update();

create or replace function public.after_setting_change() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  insert into public.activity_logs (actor_id, action, target_type, target_id) values (auth.uid(), 'Setting updated', 'setting', new.setting_key);
  return new;
end;
$$;
drop trigger if exists trg_setting_change on public.system_settings;
create trigger trg_setting_change after insert or update on public.system_settings for each row execute function public.after_setting_change();

-- ---------- RPC: SUBMIT APPLICATION (FR-04, BR-03/04/06) ----------
create or replace function public.submit_application(p_posting_id uuid, p_document_ids uuid[])
returns uuid language plpgsql security definer set search_path = public as
$$
declare p record; app_id uuid; d uuid; has_resume boolean;
begin
  if public.app_role() <> 'student' then raise exception 'Only students can submit applications.'; end if;
  select * into p from public.ojt_postings where id = p_posting_id;
  if not found or p.status <> 'approved' then raise exception 'This posting is not available.'; end if;                                  -- BR-03
  if not p.is_active or (p.deadline is not null and p.deadline < current_date) then
    raise exception 'This posting is closed or its deadline has passed. Applications are no longer accepted.';                           -- BR-06
  end if;
  if exists (select 1 from public.applications where posting_id = p_posting_id and student_id = auth.uid()) then
    raise exception 'You have already submitted an application to this posting. Only one application per posting is allowed.';          -- BR-04
  end if;
  select exists (select 1 from public.student_documents where id = any(p_document_ids) and student_id = auth.uid() and document_type = 'resume') into has_resume;
  if not has_resume then raise exception 'Required document missing: Resume. Upload it from My Documents before submitting.'; end if;
  insert into public.applications (posting_id, student_id) values (p_posting_id, auth.uid()) returning id into app_id;
  foreach d in array p_document_ids loop
    insert into public.application_documents (application_id, document_id)
    select app_id, id from public.student_documents where id = d and student_id = auth.uid();
  end loop;
  return app_id;
end;
$$;

-- ---------- RPC: COORDINATOR DECISIONS (FR-07, BR-05) ----------
create or replace function public.decide_company(p_company uuid, p_decision text, p_remarks text)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if public.app_role() <> 'coordinator' then raise exception 'Only an OJT Coordinator can verify companies.'; end if;
  if p_decision not in ('verified','rejected') then raise exception 'Invalid decision.'; end if;
  if p_decision = 'rejected' and coalesce(trim(p_remarks), '') = '' then raise exception 'Remarks are required when rejecting a company.'; end if;
  update public.company_profiles set verification_status = p_decision, verification_remarks = nullif(trim(coalesce(p_remarks,'')), '') where user_id = p_company;
  insert into public.approval_decisions (target_type, target_id, decided_by, decision, remarks) values ('company', p_company, auth.uid(), p_decision, p_remarks);
end;
$$;

create or replace function public.decide_posting(p_posting uuid, p_decision text, p_remarks text)
returns void language plpgsql security definer set search_path = public as
$$
begin
  if public.app_role() <> 'coordinator' then raise exception 'Only an OJT Coordinator can approve or decline postings.'; end if;
  if p_decision not in ('approved','declined') then raise exception 'Invalid decision.'; end if;
  if p_decision = 'declined' and coalesce(trim(p_remarks), '') = '' then raise exception 'Remarks are required when declining a posting.'; end if;
  update public.ojt_postings set status = p_decision, remarks = nullif(trim(coalesce(p_remarks,'')), '') where id = p_posting;
  insert into public.approval_decisions (target_type, target_id, decided_by, decision, remarks) values ('posting', p_posting, auth.uid(), p_decision, p_remarks);
end;
$$;

grant execute on function public.submit_application(uuid, uuid[]) to authenticated;
grant execute on function public.decide_company(uuid, text, text) to authenticated;
grant execute on function public.decide_posting(uuid, text, text) to authenticated;
grant execute on function public.log_activity(text, text, text) to authenticated;

-- ---------- ROW LEVEL SECURITY (NFR-02) ----------
alter table public.users enable row level security;
alter table public.student_profiles enable row level security;
alter table public.company_profiles enable row level security;
alter table public.ojt_postings enable row level security;
alter table public.applications enable row level security;
alter table public.student_documents enable row level security;
alter table public.application_documents enable row level security;
alter table public.approval_decisions enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.system_settings enable row level security;
alter table public.activity_logs enable row level security;

-- users
create policy users_select on public.users for select to authenticated using (auth.uid() is not null);
create policy users_admin_update on public.users for update to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');

-- student profiles
create policy sp_select on public.student_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_staff() or public.company_has_applicant(user_id));
create policy sp_update on public.student_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- company profiles
create policy cp_select on public.company_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_staff() or verification_status = 'verified');
create policy cp_update_own on public.company_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cp_update_staff on public.company_profiles for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- postings
create policy op_select on public.ojt_postings for select to authenticated
  using (company_id = auth.uid() or public.is_staff() or (status = 'approved' and is_active));
create policy op_insert on public.ojt_postings for insert to authenticated with check (company_id = auth.uid());
create policy op_update_company on public.ojt_postings for update to authenticated using (company_id = auth.uid()) with check (company_id = auth.uid());
create policy op_update_staff on public.ojt_postings for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy op_delete_company on public.ojt_postings for delete to authenticated using (company_id = auth.uid() and status in ('draft','declined'));

-- applications (insert only through submit_application)
create policy app_select on public.applications for select to authenticated
  using (student_id = auth.uid() or public.company_owns_application(id) or public.is_staff());
create policy app_update_company on public.applications for update to authenticated
  using (public.company_owns_application(id)) with check (public.company_owns_application(id));

-- student documents
create policy sd_select on public.student_documents for select to authenticated
  using (student_id = auth.uid() or public.is_staff() or public.company_can_see_document(id));
create policy sd_insert on public.student_documents for insert to authenticated with check (student_id = auth.uid());
create policy sd_update on public.student_documents for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy sd_delete on public.student_documents for delete to authenticated using (student_id = auth.uid());

-- application documents
create policy ad_select on public.application_documents for select to authenticated
  using (public.is_staff() or public.company_owns_application(application_id)
         or exists (select 1 from public.applications a where a.id = application_id and a.student_id = auth.uid()));

-- approval decisions
create policy dec_select on public.approval_decisions for select to authenticated using (public.is_staff());

-- messages
create policy msg_select on public.messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy msg_insert on public.messages for insert to authenticated with check (sender_id = auth.uid());
create policy msg_update on public.messages for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- notifications
create policy ntf_select on public.notifications for select to authenticated using (user_id = auth.uid());
create policy ntf_update on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- system settings / activity
create policy set_select on public.system_settings for select to authenticated using (true);
create policy set_public_select on public.system_settings for select to anon using (setting_key in ('platform_name','allow_registrations'));
create policy set_admin_write on public.system_settings for all to authenticated using (public.app_role() = 'admin') with check (public.app_role() = 'admin');
create policy log_select on public.activity_logs for select to authenticated using (public.app_role() = 'admin');

-- ---------- STORAGE (private bucket for resumes / letters) ----------
insert into storage.buckets (id, name, public) values ('documents', 'documents', false) on conflict (id) do nothing;

create policy docs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy docs_update on storage.objects for update to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy docs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy docs_select on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (
    (storage.foldername(name))[1] = auth.uid()::text or public.is_staff() or public.company_can_see_path(name)));

-- ---------- REALTIME (live messages and notifications) ----------
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;

-- ---------- DEFAULT SETTINGS ----------
insert into public.system_settings (setting_key, setting_value) values
  ('platform_name','CITUHireX'),
  ('support_email','ojt.office@cit.edu'),
  ('allow_registrations','true'),
  ('session_timeout','30'),
  ('max_upload_mb','5'),
  ('allowed_file_types','pdf,doc,docx')
on conflict (setting_key) do nothing;

-- =====================================================================
-- CREATING COORDINATOR AND ADMINISTRATOR ACCOUNTS
-- 1) Register the person normally on /register (as a student), or create the user
--    in Supabase > Authentication > Users.
-- 2) Then promote the account (replace the email):
--      update public.users set role = 'coordinator' where email = 'coordinator@cit.edu';
--      update public.users set role = 'admin'       where email = 'admin@cit.edu';
--    (Run as the SQL Editor owner; the guard trigger only applies to app users.)
-- =====================================================================
