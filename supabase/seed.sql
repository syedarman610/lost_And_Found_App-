-- Seed UET Campus Building / Zone options and initial Security Staff allowlist

insert into public.campus_locations (name, zone, is_security_desk, sort_order) values
  ('CSIT Department', 'Academic Block', false, 1),
  ('Electrical Department', 'Academic Block', false, 2),
  ('Cafeteria', 'Student Commons', false, 3),
  ('Mechanical Department', 'Academic Block', false, 4),
  ('UET Mosque', 'Campus Grounds', false, 5),
  ('Parking', 'Campus Grounds', false, 6),
  ('Civil Department', 'Academic Block', false, 7),
  ('Computer System Department', 'Academic Block', false, 8),
  ('CMS', 'Administration', true, 9)
on conflict (name) do update
set
  zone = excluded.zone,
  is_security_desk = excluded.is_security_desk,
  sort_order = excluded.sort_order;

-- Replace with real Campus Security staff emails before production launch
insert into public.security_staff_emails (email) values
  ('security@university.edu')
on conflict (email) do nothing;
