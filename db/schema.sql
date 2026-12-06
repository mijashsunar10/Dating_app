-- Amora database for plain PostgreSQL (pgAdmin). Run with: npm run db:setup
-- Only the Next.js server talks to this database. Every function that costs money
-- or has a limit takes the signed-in user's id (me) from the server session.
-- Numbers must match src/lib/catalog.ts:
--   Free: 5 swipes a day, 5 visible profiles, no messages (chat needs Premium or a coin unlock).
--   Coins: Super Like 5, Boost 30 (30 minutes), unlock a chat 20.


-- ───────────────────────── Accounts ─────────────────────────
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  created_at timestamptz not null default now()
);
-- Email check: accounts that existed before this column was added count as verified.
alter table users add column if not exists email_verified_at timestamptz default now();
alter table users alter column email_verified_at drop default;

create table if not exists email_verifications (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions (user_id);

-- Password reset links. Only a hash of the token is stored; a link works once, for 1 hour.
create table if not exists password_resets (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists password_resets_user_idx on password_resets (user_id, created_at);

-- Rate limits for login, sign-up and password reset (keys look like 'login:email:x' or 'signup:ip:1.2.3.4').
create table if not exists rate_hits (
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_hits_key_idx on rate_hits (key, created_at);

create table if not exists profiles (
  id uuid primary key references users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  birthdate date,
  gender text check (gender in ('woman', 'man', 'nonbinary')),
  interested_in text check (interested_in in ('women', 'men', 'everyone')),
  city text check (char_length(city) <= 60),
  bio text check (char_length(bio) <= 500),
  verified boolean not null default false,
  verification_status text not null default 'none' check (verification_status in ('none', 'pending', 'approved', 'rejected')),
  selfie_path text,
  is_admin boolean not null default false,
  banned boolean not null default false,
  incognito boolean not null default false,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── App data ─────────────────────────
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists photos_user_idx on photos (user_id, position);

create table if not exists swipes (
  swiper_id uuid not null references profiles (id) on delete cascade,
  target_id uuid not null references profiles (id) on delete cascade,
  kind text not null check (kind in ('like', 'pass', 'super')),
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_id),
  check (swiper_id <> target_id)
);
create index if not exists swipes_target_idx on swipes (target_id) where kind <> 'pass';
create index if not exists swipes_today_idx on swipes (swiper_id, created_at);

-- kind 'request' = a Premium user messaged before matching; it becomes 'match' when the other person replies or likes back.
create table if not exists matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references profiles (id) on delete cascade,
  user_b uuid not null references profiles (id) on delete cascade,
  kind text not null default 'match' check (kind in ('match', 'request')),
  requested_by uuid references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  match_id uuid not null references matches (id) on delete cascade,
  sender_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists messages_match_idx on messages (match_id, id);

create table if not exists chat_unlocks (
  match_id uuid not null references matches (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (match_id, user_id)
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  provider text not null check (provider in ('esewa', 'khalti')),
  product text not null,
  amount int not null check (amount > 0), -- NPR
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  provider_ref text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists payments_user_idx on payments (user_id, created_at desc);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  plan text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  payment_id uuid references payments (id)
);
create index if not exists subscriptions_user_idx on subscriptions (user_id, ends_at desc);

create table if not exists coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  delta int not null,
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists coin_ledger_user_idx on coin_ledger (user_id);

create table if not exists boosts (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  ends_at timestamptz not null
);
create index if not exists boosts_user_idx on boosts (user_id, ends_at desc);

create table if not exists blocks (
  blocker_id uuid not null references profiles (id) on delete cascade,
  blocked_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references profiles (id) on delete cascade,
  reported_id uuid not null references profiles (id) on delete cascade,
  reason text not null check (reason in ('fake', 'harassment', 'inappropriate', 'scam', 'underage', 'other')),
  details text check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

-- ───────────────────────── Helpers ─────────────────────────
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists profiles_touch_updated_at on profiles;
create trigger profiles_touch_updated_at before update on profiles for each row execute function touch_updated_at();

create or replace function age_of(d date) returns int language sql stable as $$
  select extract(year from age(current_date, d))::int
$$;

-- Start of today in Nepal time; free limits reset at midnight in Kathmandu.
create or replace function today_np() returns timestamptz language sql stable as $$
  select date_trunc('day', now() at time zone 'Asia/Kathmandu') at time zone 'Asia/Kathmandu'
$$;

create or replace function is_premium(uid uuid) returns boolean language sql stable as $$
  select exists (select 1 from subscriptions s where s.user_id = uid and s.ends_at > now())
$$;

create or replace function is_blocked(a uuid, b uuid) returns boolean language sql stable as $$
  select exists (select 1 from blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;

create or replace function coin_balance(uid uuid) returns int language sql stable as $$
  select coalesce(sum(delta), 0)::int from coin_ledger where user_id = uid
$$;

create or replace function spend_coins(uid uuid, amount int, why text, ref text) returns void language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('coins:' || uid::text));
  if coin_balance(uid) < amount then raise exception 'not_enough_coins'; end if;
  insert into coin_ledger (user_id, delta, reason, ref) values (uid, -amount, why, ref);
end;
$$;

create or replace function first_photo(uid uuid) returns text language sql stable as $$
  select path from photos where user_id = uid order by position, created_at limit 1
$$;

create or replace function require_active_user(me uuid) returns uuid language plpgsql stable as $$
begin
  if me is null or not exists (select 1 from profiles where id = me) then raise exception 'not_signed_in'; end if;
  if exists (select 1 from profiles where id = me and banned) then raise exception 'banned'; end if;
  return me;
end;
$$;

-- Liking and chatting need a confirmed email, so throwaway accounts can't spam people.
create or replace function require_verified_email(me uuid) returns void language plpgsql stable as $$
begin
  if exists (select 1 from users where id = me and email_verified_at is null) then raise exception 'email_not_verified'; end if;
end;
$$;

-- Called after eSewa or Khalti confirms a payment. Safe to call twice.
create or replace function fulfill_payment(p_payment uuid, p_ref text) returns boolean language plpgsql as $$
declare
  pay payments;
  cur timestamptz;
begin
  select * into pay from payments where id = p_payment for update;
  if pay.id is null then raise exception 'not_found'; end if;
  if pay.status = 'paid' then return false; end if;
  update payments set status = 'paid', provider_ref = p_ref, paid_at = now() where id = pay.id;

  if pay.product in ('premium_1m', 'premium_3m') then
    select max(ends_at) into cur from subscriptions where user_id = pay.user_id;
    insert into subscriptions (user_id, plan, starts_at, ends_at, payment_id)
    values (pay.user_id, pay.product, now(),
      greatest(coalesce(cur, now()), now()) + case when pay.product = 'premium_1m' then interval '1 month' else interval '3 months' end,
      pay.id);
  elsif pay.product in ('coins_50', 'coins_120', 'coins_300') then
    insert into coin_ledger (user_id, delta, reason, ref) values (pay.user_id, split_part(pay.product, '_', 2)::int, 'purchase', pay.id::text);
  else
    raise exception 'unknown_product';
  end if;
  return true;
end;
$$;

-- ───────────────────────── App functions (me = signed-in user) ─────────────────────────
create or replace function my_account(me uuid) returns jsonb language plpgsql as $$
declare
  p profiles;
begin
  update profiles set last_active_at = now() where id = me returning * into p;
  if p.id is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object(
    'premium_until', (select max(ends_at) from subscriptions where user_id = me and ends_at > now()),
    'coins', coin_balance(me),
    'swipes_today', (select count(*) from swipes where swiper_id = me and created_at >= today_np()),
    'boost_until', (select max(ends_at) from boosts where user_id = me and ends_at > now()),
    'photo_count', (select count(*) from photos where user_id = me),
    'profile_complete', p.birthdate is not null and p.gender is not null and p.interested_in is not null
      and p.city is not null and exists (select 1 from photos where user_id = me),
    'verified', p.verified,
    'verification_status', p.verification_status,
    'incognito', p.incognito,
    'is_admin', p.is_admin,
    'banned', p.banned,
    'email_verified', (select email_verified_at is not null from users where id = me)
  );
end;
$$;

create or replace function discover_profiles(me_id uuid, p_min_age int, p_max_age int, p_city text)
returns table (id uuid, name text, age int, city text, bio text, photos text[], verified boolean, boosted boolean, locked boolean)
language plpgsql as $$
#variable_conflict use_column
declare
  me profiles;
  premium boolean;
  free_left int;
begin
  select * into me from profiles p where p.id = require_active_user(me_id);
  premium := is_premium(me.id);
  -- Free users see 5 people a day in total: whoever they already swiped today counts.
  free_left := case when premium then 60 else greatest(0, 5 - (select count(*) from swipes where swiper_id = me.id and created_at >= today_np())::int) end;
  if not premium then p_min_age := 18; p_max_age := 99; p_city := null; end if; -- filters are Premium

  return query
  with candidates as (
    select p.id, p.display_name, age_of(p.birthdate) as age, p.city, p.bio, p.verified, p.last_active_at,
      exists (select 1 from boosts b where b.user_id = p.id and b.ends_at > now()) as boosted,
      (select array_agg(ph.path order by ph.position, ph.created_at) from photos ph where ph.user_id = p.id) as photos
    from profiles p
    where p.id <> me.id and not p.banned
      and p.birthdate is not null and p.city is not null and p.gender is not null and p.interested_in is not null
      and (me.interested_in = 'everyone' or (me.interested_in = 'women' and p.gender = 'woman') or (me.interested_in = 'men' and p.gender = 'man'))
      and (p.interested_in = 'everyone' or (p.interested_in = 'women' and me.gender = 'woman') or (p.interested_in = 'men' and me.gender = 'man'))
      and not exists (select 1 from swipes s where s.swiper_id = me.id and s.target_id = p.id)
      and not is_blocked(me.id, p.id)
      and (not p.incognito or exists (select 1 from swipes s where s.swiper_id = p.id and s.target_id = me.id and s.kind <> 'pass'))
      and age_of(p.birthdate) between p_min_age and p_max_age
      and (p_city is null or p.city ilike p_city)
  ),
  ranked as (
    select c.*, row_number() over (order by c.boosted desc, c.verified desc, c.last_active_at desc) as rn
    from candidates c where c.photos is not null
    order by rn limit 60
  )
  -- Free users get what's left of their 5 a day in full; the rest come back empty and show blurred.
  select
    case when r.rn > free_left then null else r.id end,
    case when r.rn > free_left then null else r.display_name end,
    case when r.rn > free_left then null else r.age end,
    case when r.rn > free_left then null else r.city end,
    case when r.rn > free_left then null else r.bio end,
    case when r.rn > free_left then null else r.photos end,
    case when r.rn > free_left then false else r.verified end,
    case when r.rn > free_left then false else r.boosted end,
    r.rn > free_left
  from ranked r order by r.rn;
end;
$$;

create or replace function swipe(me_id uuid, p_target uuid, p_kind text) returns jsonb language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
  v_match uuid;
begin
  perform require_verified_email(me);
  if p_kind not in ('like', 'pass', 'super') or p_target = me then raise exception 'bad_request'; end if;
  if not exists (select 1 from profiles where id = p_target and not banned) or is_blocked(me, p_target) then raise exception 'not_found'; end if;

  perform pg_advisory_xact_lock(hashtext('swipe:' || me::text));
  if not is_premium(me) and (select count(*) from swipes where swiper_id = me and created_at >= today_np()) >= 5 then
    raise exception 'daily_swipe_limit';
  end if;
  if p_kind = 'super' then perform spend_coins(me, 5, 'super_like', p_target::text); end if;

  insert into swipes (swiper_id, target_id, kind) values (me, p_target, p_kind)
  on conflict (swiper_id, target_id) do update set kind = excluded.kind, created_at = now();

  if p_kind <> 'pass' and exists (select 1 from swipes where swiper_id = p_target and target_id = me and kind <> 'pass') then
    insert into matches (user_a, user_b) values (least(me, p_target), greatest(me, p_target))
    on conflict (user_a, user_b) do update set kind = 'match'
    returning id into v_match;
    return jsonb_build_object('matched', true, 'match_id', v_match);
  end if;
  return jsonb_build_object('matched', false);
end;
$$;

-- Premium: undo the last swipe if it was a pass.
create or replace function rewind(me_id uuid) returns uuid language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
  last_swipe swipes;
begin
  if not is_premium(me) then raise exception 'premium_required'; end if;
  select * into last_swipe from swipes where swiper_id = me order by created_at desc limit 1;
  if last_swipe.target_id is null or last_swipe.kind <> 'pass' then raise exception 'nothing_to_rewind'; end if;
  delete from swipes where swiper_id = me and target_id = last_swipe.target_id;
  return last_swipe.target_id;
end;
$$;

-- Premium: message someone before matching.
create or replace function start_chat(me_id uuid, p_target uuid) returns uuid language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
  v_match uuid;
begin
  perform require_verified_email(me);
  if not is_premium(me) then raise exception 'premium_required'; end if;
  if p_target = me or not exists (select 1 from profiles where id = p_target and not banned) or is_blocked(me, p_target) then
    raise exception 'not_found';
  end if;
  insert into swipes as s (swiper_id, target_id, kind) values (me, p_target, 'like')
  on conflict (swiper_id, target_id) do update set kind = case when s.kind = 'pass' then 'like' else s.kind end;
  insert into matches (user_a, user_b, kind, requested_by) values (least(me, p_target), greatest(me, p_target), 'request', me)
  on conflict (user_a, user_b) do nothing;
  select id into v_match from matches where user_a = least(me, p_target) and user_b = greatest(me, p_target);
  if exists (select 1 from swipes where swiper_id = p_target and target_id = me and kind <> 'pass') then
    update matches set kind = 'match' where id = v_match;
  end if;
  return v_match;
end;
$$;

create or replace function send_message(me_id uuid, p_match uuid, p_body text) returns bigint language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
  m matches;
  other uuid;
  v_id bigint;
begin
  perform require_verified_email(me);
  select * into m from matches where id = p_match;
  if m.id is null or me not in (m.user_a, m.user_b) then raise exception 'not_found'; end if;
  other := case when m.user_a = me then m.user_b else m.user_a end;
  if is_blocked(me, other) or exists (select 1 from profiles where id = other and banned) then raise exception 'blocked'; end if;

  p_body := btrim(p_body);
  if char_length(p_body) = 0 or char_length(p_body) > 1000 then raise exception 'bad_request'; end if;

  perform pg_advisory_xact_lock(hashtext('msg:' || me::text || m.id::text));
  if not is_premium(me)
     and not exists (select 1 from chat_unlocks where match_id = m.id and user_id = me)
     and (select count(*) from messages where match_id = m.id and sender_id = me) >= 0 then
    raise exception 'free_message_limit';
  end if;

  if m.kind = 'request' and m.requested_by <> me then update matches set kind = 'match' where id = m.id; end if;
  insert into messages (match_id, sender_id, body) values (m.id, me, p_body) returning id into v_id;
  return v_id;
end;
$$;

create or replace function unlock_chat(me_id uuid, p_match uuid) returns void language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
begin
  if not exists (select 1 from matches where id = p_match and me in (user_a, user_b)) then raise exception 'not_found'; end if;
  if exists (select 1 from chat_unlocks where match_id = p_match and user_id = me) then return; end if;
  perform spend_coins(me, 20, 'unlock_chat', p_match::text);
  insert into chat_unlocks (match_id, user_id) values (p_match, me);
end;
$$;

create or replace function boost(me_id uuid) returns timestamptz language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
  v_end timestamptz;
begin
  perform spend_coins(me, 30, 'boost', null);
  v_end := greatest(now(), coalesce((select max(ends_at) from boosts where user_id = me), now())) + interval '30 minutes';
  insert into boosts (user_id, ends_at) values (me, v_end);
  return v_end;
end;
$$;

create or replace function set_incognito(me_id uuid, p_on boolean) returns void language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
begin
  if p_on and not is_premium(me) then raise exception 'premium_required'; end if;
  update profiles set incognito = p_on where id = me;
end;
$$;

create or replace function add_photo(me_id uuid, p_path text) returns uuid language plpgsql as $$
declare
  me uuid := require_active_user(me_id);
  v_id uuid;
begin
  if p_path not like me::text || '/%' or p_path like '%..%' then raise exception 'bad_request'; end if;
  perform pg_advisory_xact_lock(hashtext('photos:' || me::text));
  if (select count(*) from photos where user_id = me) >= 6 then raise exception 'photo_limit'; end if;
  insert into photos (user_id, path, position)
  values (me, p_path, coalesce((select max(position) + 1 from photos where user_id = me), 0))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function liked_me(me_id uuid)
returns table (id uuid, name text, age int, city text, photo text, verified boolean, super boolean, locked boolean)
language plpgsql as $$
#variable_conflict use_column
declare
  me uuid := require_active_user(me_id);
  premium boolean := is_premium(me);
begin
  -- Free users only learn how many people liked them.
  return query
  select
    case when premium then p.id end,
    case when premium then p.display_name end,
    case when premium then age_of(p.birthdate) end,
    case when premium then p.city end,
    case when premium then first_photo(p.id) end,
    case when premium then p.verified else false end,
    s.kind = 'super',
    not premium
  from swipes s join profiles p on p.id = s.swiper_id
  where s.target_id = me and s.kind <> 'pass' and not p.banned and not is_blocked(me, p.id)
    and not exists (select 1 from swipes s2 where s2.swiper_id = me and s2.target_id = p.id)
  order by s.created_at desc limit 100;
end;
$$;

create or replace function my_matches(me_id uuid)
returns table (match_id uuid, kind text, requested_by_me boolean, other_id uuid, name text, age int, city text,
  photo text, verified boolean, last_message text, last_sender_me boolean, last_at timestamptz)
language plpgsql as $$
#variable_conflict use_column
declare
  me uuid := require_active_user(me_id);
begin
  return query
  select m.id, m.kind, coalesce(m.requested_by = me, false), p.id, p.display_name, age_of(p.birthdate), p.city,
    first_photo(p.id), p.verified, lm.body, lm.sender_id = me, coalesce(lm.created_at, m.created_at)
  from matches m
  join profiles p on p.id = case when m.user_a = me then m.user_b else m.user_a end
  left join lateral (
    select msg.body, msg.sender_id, msg.created_at from messages msg where msg.match_id = m.id order by msg.id desc limit 1
  ) lm on true
  where me in (m.user_a, m.user_b) and not p.banned and not is_blocked(me, p.id)
  order by coalesce(lm.created_at, m.created_at) desc;
end;
$$;

create or replace function match_detail(me_id uuid, p_match uuid)
returns table (match_id uuid, kind text, requested_by_me boolean, other_id uuid, name text, age int, city text, bio text,
  photos text[], verified boolean, my_sent int, unlocked boolean, premium boolean)
language plpgsql as $$
#variable_conflict use_column
declare
  me uuid := require_active_user(me_id);
begin
  return query
  select m.id, m.kind, coalesce(m.requested_by = me, false), p.id, p.display_name, age_of(p.birthdate), p.city, p.bio,
    (select array_agg(ph.path order by ph.position, ph.created_at) from photos ph where ph.user_id = p.id),
    p.verified,
    (select count(*)::int from messages msg where msg.match_id = m.id and msg.sender_id = me),
    exists (select 1 from chat_unlocks u where u.match_id = m.id and u.user_id = me),
    is_premium(me)
  from matches m
  join profiles p on p.id = case when m.user_a = me then m.user_b else m.user_a end
  where m.id = p_match and me in (m.user_a, m.user_b) and not p.banned and not is_blocked(me, p.id);
end;
$$;

-- Make yourself admin (replace the email), then open /admin:
-- update profiles set is_admin = true where id = (select id from users where email = 'you@example.com');
