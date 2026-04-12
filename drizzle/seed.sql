-- Seed: Layout Zones (9 zones required by the layout builder)
INSERT INTO layout_zones (zone_key, label) VALUES
  ('head',             'Head (Scripts / CSS)'),
  ('sidebar1',         'Sidebar'),
  ('footer',           'Footer Main'),
  ('footer2',          'Footer Row 2'),
  ('footer3',          'Footer Row 3'),
  ('top_content',      'Top Content Bar'),
  ('bottom_content',   'Bottom Content Bar'),
  ('homepage_bottom',  'Homepage Bottom'),
  ('footer_copyright', 'Footer Copyright');

-- Seed: Default Site Settings
INSERT INTO site_settings (key, value) VALUES
  ('site_name',         'OneStation'),
  ('site_description',  'Free online HTML5 games — play instantly, no download required.'),
  ('site_keywords',     'free online games, html5 games, browser games'),
  ('site_logo',         ''),
  ('admin_logo',        ''),
  ('site_favicon',      ''),
  ('site_language',     'en'),
  ('head_scripts',      ''),
  ('robots_txt',        'User-agent: *\nAllow: /\n\nSitemap: /sitemap.xml'),
  ('sitemap_enabled',   'true');
