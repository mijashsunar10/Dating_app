-- Phases 2–9: photos, swipes, matches, chat, free/paid limits, payments, coins,
-- safety, verification and admin. Run after 0001_profiles.sql.
--
-- Rule: anything that costs money or has a limit goes through a security definer
-- function below, so the browser can never skip a check. Numbers here must match
-- src/lib/catalog.ts.
--   Free: 25 swipes a day, 10 visible profiles, 3 messages per match.
--   Coins: Super Like 5, Boost 30 (30 minutes), unlock a chat 20.

-- ───────────────────────── Profiles: server-managed columns ─────────────────────────
alter table public.profiles
  add column verified boolean not null default false,
  add column verification_status text not null default 'none'
    check (verification_status in ('none', 'pending', 'approved', 'rejected')),
  add column selfie_path text,
  add column is_admin boolean not null default false,
  add column banned boolean not null default false,
  add column incognito boolean not null default false,
  add column last_active_at timestamptz not null default now();

-- People may only edit their own public fields. Everything else is set by these functions or the admin panel.
drop policy "Insert own profile" on public.profiles;
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, birthdate, gender, interested_in, city, bio) on public.profiles to authenticated;

-- ───────────────────────── Tables ─────────────────────────
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index photos_user_idx on public.photos (user_id, position);

create table public.swipes (
  swiper_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('like', 'pass', 'super')),
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_id),
  check (swiper_id <> target_id)
);
create index swipes_target_idx on public.swipes (target_id) where kind <> 'pass';
create index swipes_today_idx on public.swipes (swiper_id, created_at);

-- kind 'request' = a Premium user messaged before matching. It becomes 'match' when the other person replies or likes back.
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'match' check (kind in ('match', 'request')),
  requested_by uuid references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table public.messages (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_match_idx on public.messages (match_id, created_at);

create table public.chat_unlocks (
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (match_id, user_id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('esewa', 'khalti')),
  product text not null,
  amount int not null check (amount > 0), -- NPR
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  provider_ref text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index payments_user_idx on public.payments (user_id, created_at desc);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  payment_id uuid references public.payments (id)
);
create index subscriptions_user_idx on public.subscriptions (user_id, ends_at desc);

create table public.coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null,
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);
create index coin_ledger_user_idx on public.coin_ledger (user_id);

create table public.boosts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  ends_at timestamptz not null
);
create index boosts_user_idx on public.boosts (user_id, ends_at desc);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('fake', 'harassment', 'inappropriate', 'scam', 'underage', 'other')),
  details text check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

-- ───────────────────────── Row level security ─────────────────────────
-- Other people's rows are never read directly; the functions below return only what may be shown.
alter table public.photos enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.chat_unlocks enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.coin_ledger enable row level security;
alter table public.boosts enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

create policy "Own photos" on public.photos for select to authenticated using (user_id = (select auth.uid()));
create policy "Delete own photos" on public.photos for delete to authenticated using (user_id = (select auth.uid()));
create policy "Own swipes" on public.swipes for select to authenticated using (swiper_id = (select auth.uid()));
create policy "Own matches" on public.matches for select to authenticated
  using ((select auth.uid()) in (user_a, user_b));
-- Needed for realtime chat: people receive new messages only in their own matches.
create policy "Messages in own matches" on public.messages for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id and (select auth.uid()) in (m.user_a, m.user_b)));
create policy "Own unlocks" on public.chat_unlocks for select to authenticated using (user_id = (select auth.uid()));
create policy "Own payments" on public.payments for select to authenticated using (user_id = (select auth.uid()));
create policy "Own subscriptions" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "Own coins" on public.coin_ledger for select to authenticated using (user_id = (select auth.uid()));
create policy "Own boosts" on public.boosts for select to authenticated using (user_id = (select auth.uid()));
create policy "Own blocks" on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy "Add own blocks" on public.blocks for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "Remove own blocks" on public.blocks for delete to authenticated using (blocker_id = (select auth.uid()));
create policy "Own reports" on public.reports for select to authenticated using (reporter_id = (select auth.uid()));
create policy "Add own reports" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');

alter publication supabase_realtime add table public.messages;

-- ───────────────────────── Storage ─────────────────────────
-- photos: public (shown on cards). selfies: private (only the owner and the admin panel).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('selfies', 'selfies', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "See own photo files" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Delete own photo files" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Upload own selfie" on storage.objects for insert to authenticated
  with check (bucket_id = 'selfies' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "See own selfie" on storage.objects for select to authenticated
  using (bucket_id = 'selfies' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ───────────────────────── Internal helpers (not callable from the browser) ─────────────────────────
create function public.age_of(d date) returns int
language sql stable set search_path = '' as $$
  select extract(year from age(current_date, d))::int
$$;

-- Start of today in Nepal time; free limits reset at midnight in Kathmandu.
create function public.today_np() returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('day', now() at time zone 'Asia/Kathmandu') at time zone 'Asia/Kathmandu'
$$;

create function public.is_premium(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.subscriptions s where s.user_id = uid and s.ends_at > now())
$$;

create function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  )
$$;

create function public.coin_balance(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(delta), 0)::int from public.coin_ledger where user_id = uid
$$;

create function public.spend_coins(uid uuid, amount int, why text, ref text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('coins:' || uid::text));
  if public.coin_balance(uid) < amount then
    raise exception 'not_enough_coins';
  end if;
  insert into public.coin_ledger (user_id, delta, reason, ref) values (uid, -amount, why, ref);
end;
$$;

create function public.first_photo(uid uuid) returns text
language sql stable security definer set search_path = '' as $$
  select path from public.photos where user_id = uid order by position, created_at limit 1
$$;

create function public.require_active_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if exists (select 1 from public.profiles where id = me and banned) then raise exception 'banned'; end if;
  return me;
end;
$$;

-- Called by the server (secret key) after eSewa or Khalti confirms a payment. Safe to call twice.
create function public.fulfill_payment(p_payment uuid, p_ref text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  pay public.payments;
  cur timestamptz;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found'; end if;
  if pay.status = 'paid' then return false; end if;

  update public.payments set status = 'paid', provider_ref = p_ref, paid_at = now() where id = pay.id;

  if pay.product in ('premium_1m', 'premium_3m') then
    select max(ends_at) into cur from public.subscriptions where user_id = pay.user_id;
    insert into public.subscriptions (user_id, plan, starts_at, ends_at, payment_id)
    values (
      pay.user_id, pay.product, now(),
      greatest(coalesce(cur, now()), now())
        + case when pay.product = 'premium_1m' then interval '1 month' else interval '3 months' end,
      pay.id
    );
  elsif pay.product in ('coins_50', 'coins_120', 'coins_300') then
    insert into public.coin_ledger (user_id, delta, reason, ref)
    values (pay.user_id, split_part(pay.product, '_', 2)::int, 'purchase', pay.id::text);
  else
    raise exception 'unknown_product';
  end if;
  return true;
end;
$$;

-- ───────────────────────── Functions the app calls ─────────────────────────
create function public.my_account() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  p public.profiles;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  update public.profiles set last_active_at = now() where id = me returning * into p;
  return jsonb_build_object(
    'premium_until', (select max(ends_at) from public.subscriptions where user_id = me and ends_at > now()),
    'coins', public.coin_balance(me),
    'swipes_today', (select count(*) from public.swipes where swiper_id = me and created_at >= public.today_np()),
    'boost_until', (select max(ends_at) from public.boosts where user_id = me and ends_at > now()),
    'photo_count', (select count(*) from public.photos where user_id = me),
    'profile_complete', p.birthdate is not null and p.gender is not null and p.interested_in is not null
      and p.city is not null and exists (select 1 from public.photos where user_id = me),
    'verified', p.verified,
    'verification_status', p.verification_status,
    'incognito', p.incognito,
    'is_admin', p.is_admin,
    'banned', p.banned
  );
end;
$$;

create function public.discover_profiles(p_min_age int default 18, p_max_age int default 99, p_city text default null)
returns table (id uuid, name text, age int, city text, bio text, photos text[], verified boolean, boosted boolean, locked boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me public.profiles;
  premium boolean;
begin
  select * into me from public.profiles p where p.id = public.require_active_user();
  premium := public.is_premium(me.id);
  if not premium then
    -- Filters are a Premium feature.
    p_min_age := 18; p_max_age := 99; p_city := null;
  end if;

  return query
  with candidates as (
    select
      p.id, p.display_name, public.age_of(p.birthdate) as age, p.city, p.bio, p.verified, p.last_active_at,
      exists (select 1 from public.boosts b where b.user_id = p.id and b.ends_at > now()) as boosted,
      (select array_agg(ph.path order by ph.position, ph.created_at) from public.photos ph where ph.user_id = p.id) as photos
    from public.profiles p
    where p.id <> me.id
      and not p.banned
      and p.birthdate is not null and p.city is not null and p.gender is not null and p.interested_in is not null
      and (me.interested_in = 'everyone'
        or (me.interested_in = 'women' and p.gender = 'woman')
        or (me.interested_in = 'men' and p.gender = 'man'))
      and (p.interested_in = 'everyone'
        or (p.interested_in = 'women' and me.gender = 'woman')
        or (p.interested_in = 'men' and me.gender = 'man'))
      and not exists (select 1 from public.swipes s where s.swiper_id = me.id and s.target_id = p.id)
      and not public.is_blocked(me.id, p.id)
      -- Incognito people only appear to those they already liked.
      and (not p.incognito or exists (
        select 1 from public.swipes s where s.swiper_id = p.id and s.target_id = me.id and s.kind <> 'pass'))
      and public.age_of(p.birthdate) between p_min_age and p_max_age
      and (p_city is null or p.city ilike p_city)
  ),
  ranked as (
    select c.*, row_number() over (order by c.boosted desc, c.verified desc, c.last_active_at desc) as rn
    from candidates c
    where c.photos is not null
    order by rn
    limit 60
  )
  -- Free users get full details for the first 10; the rest come back empty and are shown blurred.
  select
    case when r.rn > 10 and not premium then null else r.id end,
    case when r.rn > 10 and not premium then null else r.display_name end,
    case when r.rn > 10 and not premium then null else r.age end,
    case when r.rn > 10 and not premium then null else r.city end,
    case when r.rn > 10 and not premium then null else r.bio end,
    case when r.rn > 10 and not premium then null else r.photos end,
    case when r.rn > 10 and not premium then false else r.verified end,
    case when r.rn > 10 and not premium then false else r.boosted end,
    r.rn > 10 and not premium
  from ranked r
  order by r.rn;
end;
$$;

create function public.swipe(p_target uuid, p_kind text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
  v_match uuid;
begin
  if p_kind not in ('like', 'pass', 'super') or p_target = me then raise exception 'bad_request'; end if;
  if not exists (select 1 from public.profiles where id = p_target and not banned) or public.is_blocked(me, p_target) then
    raise exception 'not_found';
  end if;

  perform pg_advisory_xact_lock(hashtext('swipe:' || me::text));
  if not public.is_premium(me)
     and (select count(*) from public.swipes where swiper_id = me and created_at >= public.today_np()) >= 25 then
    raise exception 'daily_swipe_limit';
  end if;
  if p_kind = 'super' then
    perform public.spend_coins(me, 5, 'super_like', p_target::text);
  end if;

  insert into public.swipes (swiper_id, target_id, kind) values (me, p_target, p_kind)
  on conflict (swiper_id, target_id) do update set kind = excluded.kind, created_at = now();

  if p_kind <> 'pass' and exists (
    select 1 from public.swipes where swiper_id = p_target and target_id = me and kind <> 'pass'
  ) then
    insert into public.matches (user_a, user_b) values (least(me, p_target), greatest(me, p_target))
    on conflict (user_a, user_b) do update set kind = 'match'
    returning id into v_match;
    return jsonb_build_object('matched', true, 'match_id', v_match);
  end if;
  return jsonb_build_object('matched', false);
end;
$$;

-- Premium: undo the last swipe if it was a pass.
create function public.rewind() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
  last_swipe public.swipes;
begin
  if not public.is_premium(me) then raise exception 'premium_required'; end if;
  select * into last_swipe from public.swipes where swiper_id = me order by created_at desc limit 1;
  if last_swipe.target_id is null or last_swipe.kind <> 'pass' then raise exception 'nothing_to_rewind'; end if;
  delete from public.swipes where swiper_id = me and target_id = last_swipe.target_id;
  return last_swipe.target_id;
end;
$$;

-- Premium: message someone before matching.
create function public.start_chat(p_target uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
  v_match uuid;
begin
  if not public.is_premium(me) then raise exception 'premium_required'; end if;
  if p_target = me or not exists (select 1 from public.profiles where id = p_target and not banned)
     or public.is_blocked(me, p_target) then
    raise exception 'not_found';
  end if;

  insert into public.swipes as s (swiper_id, target_id, kind) values (me, p_target, 'like')
  on conflict (swiper_id, target_id) do update set kind = case when s.kind = 'pass' then 'like' else s.kind end;

  insert into public.matches (user_a, user_b, kind, requested_by)
  values (least(me, p_target), greatest(me, p_target), 'request', me)
  on conflict (user_a, user_b) do nothing;
  select id into v_match from public.matches where user_a = least(me, p_target) and user_b = greatest(me, p_target);

  if exists (select 1 from public.swipes where swiper_id = p_target and target_id = me and kind <> 'pass') then
    update public.matches set kind = 'match' where id = v_match;
  end if;
  return v_match;
end;
$$;

create function public.send_message(p_match uuid, p_body text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
  m public.matches;
  other uuid;
  v_id bigint;
begin
  select * into m from public.matches where id = p_match;
  if m.id is null or me not in (m.user_a, m.user_b) then raise exception 'not_found'; end if;
  other := case when m.user_a = me then m.user_b else m.user_a end;
  if public.is_blocked(me, other) or exists (select 1 from public.profiles where id = other and banned) then
    raise exception 'blocked';
  end if;

  p_body := btrim(p_body);
  if char_length(p_body) = 0 or char_length(p_body) > 1000 then raise exception 'bad_request'; end if;

  perform pg_advisory_xact_lock(hashtext('msg:' || me::text || m.id::text));
  if not public.is_premium(me)
     and not exists (select 1 from public.chat_unlocks where match_id = m.id and user_id = me)
     and (select count(*) from public.messages where match_id = m.id and sender_id = me) >= 3 then
    raise exception 'free_message_limit';
  end if;

  -- Replying to a message request accepts it.
  if m.kind = 'request' and m.requested_by <> me then
    update public.matches set kind = 'match' where id = m.id;
  end if;

  insert into public.messages (match_id, sender_id, body) values (m.id, me, p_body) returning id into v_id;
  return v_id;
end;
$$;

create function public.unlock_chat(p_match uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
begin
  if not exists (select 1 from public.matches where id = p_match and me in (user_a, user_b)) then
    raise exception 'not_found';
  end if;
  if exists (select 1 from public.chat_unlocks where match_id = p_match and user_id = me) then return; end if;
  perform public.spend_coins(me, 20, 'unlock_chat', p_match::text);
  insert into public.chat_unlocks (match_id, user_id) values (p_match, me);
end;
$$;

create function public.boost() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
  v_end timestamptz;
begin
  perform public.spend_coins(me, 30, 'boost', null);
  v_end := greatest(now(), coalesce((select max(ends_at) from public.boosts where user_id = me), now())) + interval '30 minutes';
  insert into public.boosts (user_id, ends_at) values (me, v_end);
  return v_end;
end;
$$;

create function public.set_incognito(p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
begin
  if p_on and not public.is_premium(me) then raise exception 'premium_required'; end if;
  update public.profiles set incognito = p_on where id = me;
end;
$$;

create function public.add_photo(p_path text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
  v_id uuid;
begin
  if p_path not like me::text || '/%' or p_path like '%..%' then raise exception 'bad_request'; end if;
  perform pg_advisory_xact_lock(hashtext('photos:' || me::text));
  if (select count(*) from public.photos where user_id = me) >= 6 then raise exception 'photo_limit'; end if;
  insert into public.photos (user_id, path, position)
  values (me, p_path, coalesce((select max(position) + 1 from public.photos where user_id = me), 0))
  returning id into v_id;
  return v_id;
end;
$$;

create function public.submit_selfie(p_path text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
begin
  if p_path not like me::text || '/%' or p_path like '%..%' then raise exception 'bad_request'; end if;
  update public.profiles set selfie_path = p_path, verification_status = 'pending' where id = me;
end;
$$;

create function public.liked_me()
returns table (id uuid, name text, age int, city text, photo text, verified boolean, super boolean, locked boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := public.require_active_user();
  premium boolean := public.is_premium(me);
begin
  -- Free users only learn how many people liked them.
  return query
  select
    case when premium then p.id end,
    case when premium then p.display_name end,
    case when premium then public.age_of(p.birthdate) end,
    case when premium then p.city end,
    case when premium then public.first_photo(p.id) end,
    case when premium then p.verified else false end,
    s.kind = 'super',
    not premium
  from public.swipes s
  join public.profiles p on p.id = s.swiper_id
  where s.target_id = me and s.kind <> 'pass' and not p.banned
    and not public.is_blocked(me, p.id)
    and not exists (select 1 from public.swipes s2 where s2.swiper_id = me and s2.target_id = p.id)
  order by s.created_at desc
  limit 100;
end;
$$;

create function public.my_matches()
returns table (
  match_id uuid, kind text, requested_by_me boolean, other_id uuid, name text, age int, city text,
  photo text, verified boolean, last_message text, last_sender_me boolean, last_at timestamptz
)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := public.require_active_user();
begin
  return query
  select
    m.id, m.kind, coalesce(m.requested_by = me, false), p.id, p.display_name, public.age_of(p.birthdate), p.city,
    public.first_photo(p.id), p.verified, lm.body, lm.sender_id = me, coalesce(lm.created_at, m.created_at)
  from public.matches m
  join public.profiles p on p.id = case when m.user_a = me then m.user_b else m.user_a end
  left join lateral (
    select msg.body, msg.sender_id, msg.created_at from public.messages msg
    where msg.match_id = m.id order by msg.created_at desc limit 1
  ) lm on true
  where me in (m.user_a, m.user_b) and not p.banned and not public.is_blocked(me, p.id)
  order by coalesce(lm.created_at, m.created_at) desc;
end;
$$;

create function public.match_detail(p_match uuid)
returns table (
  match_id uuid, kind text, requested_by_me boolean, other_id uuid, name text, age int, city text, bio text,
  photos text[], verified boolean, my_sent int, unlocked boolean, premium boolean
)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := public.require_active_user();
begin
  return query
  select
    m.id, m.kind, coalesce(m.requested_by = me, false), p.id, p.display_name, public.age_of(p.birthdate), p.city, p.bio,
    (select array_agg(ph.path order by ph.position, ph.created_at) from public.photos ph where ph.user_id = p.id),
    p.verified,
    (select count(*)::int from public.messages msg where msg.match_id = m.id and msg.sender_id = me),
    exists (select 1 from public.chat_unlocks u where u.match_id = m.id and u.user_id = me),
    public.is_premium(me)
  from public.matches m
  join public.profiles p on p.id = case when m.user_a = me then m.user_b else m.user_a end
  where m.id = p_match and me in (m.user_a, m.user_b) and not p.banned and not public.is_blocked(me, p.id);
end;
$$;

-- ───────────────────────── Who may call what ─────────────────────────
revoke execute on function
  public.age_of(date), public.today_np(), public.is_premium(uuid), public.is_blocked(uuid, uuid),
  public.coin_balance(uuid), public.spend_coins(uuid, int, text, text), public.first_photo(uuid),
  public.require_active_user(), public.fulfill_payment(uuid, text)
from public, anon, authenticated;
grant execute on function public.fulfill_payment(uuid, text) to service_role;

revoke execute on function
  public.my_account(), public.discover_profiles(int, int, text), public.swipe(uuid, text), public.rewind(),
  public.start_chat(uuid), public.send_message(uuid, text), public.unlock_chat(uuid), public.boost(),
  public.set_incognito(boolean), public.add_photo(text), public.submit_selfie(text), public.liked_me(),
  public.my_matches(), public.match_detail(uuid)
from public, anon;
grant execute on function
  public.my_account(), public.discover_profiles(int, int, text), public.swipe(uuid, text), public.rewind(),
  public.start_chat(uuid), public.send_message(uuid, text), public.unlock_chat(uuid), public.boost(),
  public.set_incognito(boolean), public.add_photo(text), public.submit_selfie(text), public.liked_me(),
  public.my_matches(), public.match_detail(uuid)
to authenticated;

-- Make yourself admin (replace the email), then open /admin:
-- update public.profiles set is_admin = true where id = (select id from auth.users where email = 'you@example.com');
