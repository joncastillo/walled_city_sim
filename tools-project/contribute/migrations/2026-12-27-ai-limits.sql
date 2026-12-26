-- The AI usage limit a helper has hit, the box that says to wait out a weekly one, and which account is the owner's
-- (set by hand once: update contributors set owner=1 where name='...'). Rented machines follow the owner's box.
alter table contributors add column beyond_weekly integer not null default 0;
alter table contributors add column limit_kind text;
alter table contributors add column limit_until text;
alter table contributors add column owner integer not null default 0;
