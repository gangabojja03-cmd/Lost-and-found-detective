-- ============================================================================
-- Lost & Found Detective — Supabase Schema, RLS Policies & Private Storage
-- Organization: https://supabase.com/dashboard/org/yfbpvzjapkotqcgfwsdf
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Profiles (linked to auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Campus Member',
  email text,
  phone text,
  role text not null default 'student' check (role in ('student', 'staff', 'admin')),
  campus text not null default 'north',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('staff', 'admin')
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', 'Campus Member'),
    new.email,
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create policy "Users can view own profile or staff can view all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_staff());

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ----------------------------------------------------------------------------
-- 2. Lost & Found Reports (public-safe fields)
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  case_code text unique not null default ('RPT-' || floor(1000 + random() * 9000)::int::text),
  reporter_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  type text not null check (type in ('lost', 'found')),
  title text not null,
  category text not null,
  description text not null,
  distinguishing_public text not null default '',
  campus text not null default 'north',
  building text not null,
  reported_date date not null default current_date,
  time_window text not null,
  status text not null default 'Open' check (status in ('Open', 'Under Review', 'Verified', 'Returned', 'Closed')),
  photo_path text,
  gps_lat double precision,
  gps_lng double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "Authenticated users can view campus reports"
  on public.reports for select
  to authenticated
  using (true);

create policy "Users can insert their own reports"
  on public.reports for insert
  to authenticated
  with check (reporter_id = auth.uid());

create policy "Owners or staff can update reports"
  on public.reports for update
  to authenticated
  using (reporter_id = auth.uid() or public.is_staff())
  with check (reporter_id = auth.uid() or public.is_staff());

create policy "Owners or staff can delete reports"
  on public.reports for delete
  to authenticated
  using (reporter_id = auth.uid() or public.is_staff());

-- ----------------------------------------------------------------------------
-- 3. Private Report Details (concealed verification clues & contact info)
-- ----------------------------------------------------------------------------
create table if not exists public.report_private_details (
  report_id uuid primary key references public.reports(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  private_verification_truth text not null,
  contact_preference text not null default 'In-app campus messaging only',
  private_contact text,
  created_at timestamptz not null default now()
);

alter table public.report_private_details enable row level security;

create policy "Only report owner or staff can view private details"
  on public.report_private_details for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_staff());

create policy "Users can insert private details for their own reports"
  on public.report_private_details for insert
  to authenticated
  with check (reporter_id = auth.uid());

create policy "Owners or staff can update private details"
  on public.report_private_details for update
  to authenticated
  using (reporter_id = auth.uid() or public.is_staff())
  with check (reporter_id = auth.uid() or public.is_staff());

-- ----------------------------------------------------------------------------
-- 4. Potential Matches
-- ----------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  case_code text unique not null default ('MTC-' || floor(100 + random() * 900)::int::text),
  lost_report_id uuid not null references public.reports(id) on delete cascade,
  found_report_id uuid not null references public.reports(id) on delete cascade,
  confidence integer not null check (confidence between 0 and 100),
  reasons text[] not null default '{}',
  signals jsonb not null default '{}'::jsonb,
  verification_status text not null default 'Awaiting response'
    check (verification_status in ('Awaiting response', 'Under review', 'Verified', 'Not a match')),
  reviewer_notes text not null default '',
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.matches enable row level security;

create policy "Involved users or staff can view matches"
  on public.matches for select
  to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.reports r
      where r.id in (matches.lost_report_id, matches.found_report_id)
        and r.reporter_id = auth.uid()
    )
  );

create policy "Staff or involved reporters can create matches"
  on public.matches for insert
  to authenticated
  with check (
    public.is_staff()
    or exists (
      select 1 from public.reports r
      where r.id in (lost_report_id, found_report_id)
        and r.reporter_id = auth.uid()
    )
  );

create policy "Finder or staff can update match verification status"
  on public.matches for update
  to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.reports r
      where r.id = matches.found_report_id
        and r.reporter_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Ownership Verification Questions & Responses
-- ----------------------------------------------------------------------------
create table if not exists public.verification_questions (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  prompt text not null,
  sort_order integer not null default 1
);

alter table public.verification_questions enable row level security;

create policy "Involved users or staff can view verification questions"
  on public.verification_questions for select
  to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.matches m
      join public.reports r on r.id in (m.lost_report_id, m.found_report_id)
      where m.id = verification_questions.match_id
        and r.reporter_id = auth.uid()
    )
  );

create policy "Staff or involved users can insert verification questions"
  on public.verification_questions for insert
  to authenticated
  with check (
    public.is_staff()
    or exists (
      select 1
      from public.matches m
      join public.reports r on r.id in (m.lost_report_id, m.found_report_id)
      where m.id = match_id
        and r.reporter_id = auth.uid()
    )
  );

create table if not exists public.verification_responses (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  question_id uuid not null references public.verification_questions(id) on delete cascade,
  claimant_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  answer_text text not null,
  created_at timestamptz not null default now()
);

alter table public.verification_responses enable row level security;

create policy "Claimant, finder, or staff can view verification responses"
  on public.verification_responses for select
  to authenticated
  using (
    claimant_id = auth.uid()
    or public.is_staff()
    or exists (
      select 1
      from public.matches m
      join public.reports r on r.id = m.found_report_id
      where m.id = verification_responses.match_id
        and r.reporter_id = auth.uid()
    )
  );

create policy "Claimant can submit verification responses"
  on public.verification_responses for insert
  to authenticated
  with check (claimant_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6. Safe Handoffs
-- ----------------------------------------------------------------------------
create table if not exists public.handoffs (
  id uuid primary key default gen_random_uuid(),
  match_id uuid unique not null references public.matches(id) on delete cascade,
  pickup_location text not null,
  pickup_window text not null,
  confirmed boolean not null default false,
  returned boolean not null default false,
  returned_at timestamptz,
  coordinated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

alter table public.handoffs enable row level security;

create policy "Involved users or staff can view handoffs"
  on public.handoffs for select
  to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.matches m
      join public.reports r on r.id in (m.lost_report_id, m.found_report_id)
      where m.id = handoffs.match_id
        and r.reporter_id = auth.uid()
    )
  );

create policy "Involved users or staff can upsert handoffs"
  on public.handoffs for insert
  to authenticated
  with check (
    public.is_staff()
    or exists (
      select 1
      from public.matches m
      join public.reports r on r.id in (m.lost_report_id, m.found_report_id)
      where m.id = match_id
        and r.reporter_id = auth.uid()
    )
  );

create policy "Involved users or staff can update handoffs"
  on public.handoffs for update
  to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.matches m
      join public.reports r on r.id in (m.lost_report_id, m.found_report_id)
      where m.id = handoffs.match_id
        and r.reporter_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 7. Private Storage Bucket for Item Photos
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('item-photos', 'item-photos', false)
on conflict (id) do nothing;

create policy "Users can upload item photos to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners or staff can view private item photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'item-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_staff()
    )
  );

create policy "Owners or staff can delete private item photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_staff()
    )
  );

-- ----------------------------------------------------------------------------
-- 8. Performance Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_reports_reporter_id on public.reports (reporter_id);
create index if not exists idx_reports_type_status on public.reports (type, status);
create index if not exists idx_reports_campus_building on public.reports (campus, building);
create index if not exists idx_matches_lost_found on public.matches (lost_report_id, found_report_id);
create index if not exists idx_verification_responses_match on public.verification_responses (match_id);
