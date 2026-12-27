-- Pre-sign-ups, admin editors and email campaigns (moved from Firebase).
--
-- Only the servers of bop-web and bop-admin may use these tables, with the secret key.
-- Row Level Security is on with no policies, and anon/authenticated get no grants, so the
-- publishable key (which ships inside the app) can't read or write any of this.

create table public.presignups (
  -- SHA-256 of the lowercase email. Unsubscribe links contain it, so it must never change.
  id text primary key check (id ~ '^[a-f0-9]{64}$'),
  email text not null unique check (email = lower(email)),
  first_name text not null default '',
  mode text not null check (mode in ('business', 'pleasure', 'both')),
  interests text[] not null default '{}',
  interest_other_business text not null default '',
  interest_other_pleasure text not null default '',
  -- ISO country code ("KR"). This and the three below are blank for sign-ups before 6 Dec 2026.
  nationality text not null default '',
  based text not null default '',
  sex text not null default '',
  age_range text not null default '',
  -- "Where in Seoul will you mostly meet?", asked until 6 Dec 2026 only.
  area text not null default '',
  city text not null default '',
  source text not null default '',
  locale text not null default 'en',
  age_confirmed_19_plus boolean not null default false,

  -- Consent records: what was agreed, when, and to which policy version.
  privacy_consent_agreed boolean not null default false,
  privacy_consent_at timestamptz,
  privacy_policy_version text not null default '',
  -- null = signed up before the consent checkboxes existed (30 Nov 2026).
  marketing_consent_agreed boolean,
  marketing_consent_at timestamptz,
  -- The combined "19+ and launch emails" checkbox used before 30 Nov 2026.
  old_launch_emails_consent boolean not null default false,
  -- Set = no BoP emails of any kind.
  unsubscribed_at timestamptz,

  welcome_email_sent_at timestamptz,
  last_edited_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Staff who may change data. Everyone else at @bop.global can only view.
create table public.admin_editors (
  email text primary key check (email = lower(email) and email like '%@bop.global'),
  added_by text not null default '',
  added_at timestamptz not null default now()
);

create table public.email_campaigns (
  id text primary key default gen_random_uuid()::text,
  type text not null check (type in ('launch', 'news')),
  subject text not null default '',
  headline text not null default '',
  body text not null default '',
  image_url text not null default '',
  status text not null check (status in ('sending', 'sent', 'partial', 'failed')),
  recipient_count integer not null default 0,
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  errors text[] not null default '{}',
  created_by text not null default '',
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

alter table public.presignups enable row level security;
alter table public.admin_editors enable row level security;
alter table public.email_campaigns enable row level security;

revoke all on public.presignups, public.admin_editors, public.email_campaigns from anon, authenticated;
grant select, insert, update, delete on public.presignups, public.admin_editors, public.email_campaigns to service_role;

-- Removes an editor but always keeps at least one. The lock makes two removals at the same
-- moment wait for each other, so they can't both remove "the other one".
-- Returns false when this is the last editor.
create function public.remove_admin_editor_unless_last(editor_email text)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  lock table public.admin_editors in share row exclusive mode;
  if not exists (select 1 from public.admin_editors where email <> editor_email) then
    return false;
  end if;
  delete from public.admin_editors where email = editor_email;
  return true;
end;
$$;

revoke execute on function public.remove_admin_editor_unless_last(text) from public, anon, authenticated;
grant execute on function public.remove_admin_editor_unless_last(text) to service_role;
