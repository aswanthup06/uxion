-- Migration: Create community_settings and community_groups tables
-- File: supabase/migrations/20261202000001_create_community_groups.sql
-- Stores WhatsApp community groups aligned to JOB_CATEGORIES and regional matching,
-- with a single common fallback invite link managed from the admin panel.

-- 1. Global community settings (single-row config)
CREATE TABLE IF NOT EXISTS public.community_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  common_invite_link TEXT NOT NULL DEFAULT 'https://chat.whatsapp.com/JPf5mNgzwvLAsYeZtumbgg',
  updates_channel_name TEXT NOT NULL DEFAULT 'Zenoway Updates Channel',
  updates_channel_description TEXT NOT NULL DEFAULT 'Get job alerts, important announcements, new community launches, and platform updates in one quiet, one-way WhatsApp channel.',
  updates_channel_link TEXT NOT NULL DEFAULT 'https://whatsapp.com/channel/0029VbC4AMcJpe8dy0vGfc1x',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.community_settings (
  id,
  common_invite_link,
  updates_channel_name,
  updates_channel_description,
  updates_channel_link
)
VALUES (
  'default',
  'https://chat.whatsapp.com/JPf5mNgzwvLAsYeZtumbgg',
  'Zenoway Updates Channel',
  'Get job alerts, important announcements, new community launches, and platform updates in one quiet, one-way WhatsApp channel.',
  'https://whatsapp.com/channel/0029VbC4AMcJpe8dy0vGfc1x'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Community groups table
CREATE TABLE IF NOT EXISTS public.community_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  region_key TEXT NOT NULL,
  group_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  invite_link TEXT, -- NULL means use community_settings.common_invite_link
  state_matches TEXT[] NOT NULL DEFAULT '{}',
  is_remote BOOLEAN NOT NULL DEFAULT false,
  is_other_states BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_community_category_region UNIQUE (category, region_key)
);

CREATE INDEX IF NOT EXISTS idx_community_groups_category_active
  ON public.community_groups(category, is_active, display_order);

CREATE INDEX IF NOT EXISTS idx_community_groups_region
  ON public.community_groups(region_key, is_active);

-- 3. Row Level Security
ALTER TABLE public.community_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read community settings" ON public.community_settings;
CREATE POLICY "Public can read community settings"
  ON public.community_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read active community groups" ON public.community_groups;
CREATE POLICY "Public can read active community groups"
  ON public.community_groups FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Note: Admin inserts, updates, and deletes occur server-side via SUPABASE_SERVICE_ROLE_KEY.

-- 4. Seed all 15 JOB_CATEGORIES x 9 regions (135 groups)
-- Only "UI/UX & Product Design" starts with dedicated links; all other categories
-- have invite_link = NULL and resolve to community_settings.common_invite_link.
WITH categories(category, cat_order) AS (
  VALUES
    ('UI/UX & Product Design', 1),
    ('Graphic & Visual Design', 2),
    ('Motion & 3D Design', 3),
    ('Frontend & UI Engineering', 4),
    ('Backend & Systems Engineering', 5),
    ('Full Stack Development', 6),
    ('DevOps, Cloud & Infrastructure', 7),
    ('QA & Automation Testing', 8),
    ('Data Science & AI / ML', 9),
    ('Product Management', 10),
    ('Marketing, SEO & Growth', 11),
    ('HR, Recruitment & Talent', 12),
    ('Sales & Business Development', 13),
    ('Customer Success & Support', 14),
    ('Other Tech & Creative', 15)
),
regions(region_key, group_name, description, state_matches, is_remote, is_other_states, region_order) AS (
  VALUES
    ('kerala', 'Kerala Jobs Group', 'Kochi, Kozhikode, Thiruvananthapuram, Thrissur, Kollam', ARRAY['Kerala','Kochi','Cochin','Kozhikode','Calicut','Thiruvananthapuram','Trivandrum','Thrissur','Kollam'], false, false, 1),
    ('remote', 'India Remote Jobs', 'Remote openings across India', ARRAY['Remote','Pan-India','India','Anywhere'], true, false, 2),
    ('tamil_nadu', 'Tamil Nadu Jobs Group', 'Chennai, Coimbatore, Tirunelveli, Madurai, Trichy, Salem', ARRAY['Tamil Nadu','Tamilnadu','Chennai','Coimbatore','Tirunelveli','Madurai','Trichy','Salem'], false, false, 3),
    ('uttar_pradesh', 'Uttar Pradesh Jobs Group', 'Noida, Greater Noida, Ghaziabad, Lucknow, Kanpur, Agra, Prayagraj', ARRAY['Uttar Pradesh','UP','Noida','Greater Noida','Ghaziabad','Lucknow','Kanpur','Agra','Prayagraj'], false, false, 4),
    ('karnataka', 'Karnataka Jobs Group', 'Bangalore, Mangalore, Mysore, Hubli-Dharwad, Belgaum', ARRAY['Karnataka','Bangalore','Bengaluru','Mangalore','Mangaluru','Mysore','Mysuru','Hubli','Belgaum'], false, false, 5),
    ('maharashtra', 'Maharashtra Jobs Group', 'Pune, Mumbai, Navi Mumbai, Thane, Nagpur, Nashik', ARRAY['Maharashtra','Pune','Mumbai','Navi Mumbai','Thane','Nagpur','Nashik'], false, false, 6),
    ('telangana', 'Telangana Jobs Group', 'Hyderabad, Warangal, Nizamabad, Khammam', ARRAY['Telangana','Hyderabad','Secunderabad','Warangal','Nizamabad','Khammam'], false, false, 7),
    ('delhi_ncr', 'Delhi NCR Jobs Group', 'Delhi, Gurgaon, Faridabad', ARRAY['Delhi','New Delhi','Delhi NCR','NCR','Gurgaon','Gurugram','Faridabad'], false, false, 8),
    ('other_states', 'Other States Jobs Group', 'All other states not listed above', ARRAY[]::TEXT[], false, true, 9)
),
uiux_links(region_key, invite_link) AS (
  VALUES
    ('kerala', 'https://chat.whatsapp.com/KZos56C8RXIAs1PsvwMeH4'),
    ('remote', 'https://chat.whatsapp.com/KQh0RqyGEZY44sVhxikzX6'),
    ('tamil_nadu', 'https://chat.whatsapp.com/I8UpuixA5g27hFnISqPFo1'),
    ('uttar_pradesh', 'https://chat.whatsapp.com/Had2rAA9b7eDMC3nvMktW7'),
    ('karnataka', 'https://chat.whatsapp.com/Foelmp0RLPWAEHw7YEygUJ'),
    ('maharashtra', 'https://chat.whatsapp.com/EkscWFIRJ0iIlsuH20zQY3'),
    ('telangana', 'https://chat.whatsapp.com/E2OPbNEiDJbEzJ8EsmKkHb'),
    ('delhi_ncr', 'https://chat.whatsapp.com/K9IrBwMERm2LSnFYU7YvAT'),
    ('other_states', 'https://chat.whatsapp.com/CAuqFrENQ91D05Ha42m4SQ')
)
INSERT INTO public.community_groups (
  category,
  region_key,
  group_name,
  description,
  invite_link,
  state_matches,
  is_remote,
  is_other_states,
  is_active,
  display_order
)
SELECT
  c.category,
  r.region_key,
  r.group_name,
  r.description,
  CASE WHEN c.category = 'UI/UX & Product Design' THEN u.invite_link ELSE NULL END,
  r.state_matches,
  r.is_remote,
  r.is_other_states,
  true,
  (c.cat_order * 100) + r.region_order
FROM categories c
CROSS JOIN regions r
LEFT JOIN uiux_links u ON u.region_key = r.region_key
ON CONFLICT (category, region_key) DO NOTHING;
