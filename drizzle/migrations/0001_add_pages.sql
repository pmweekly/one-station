CREATE TABLE `pages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`slug` text NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_published` integer DEFAULT 1 NOT NULL,
	`meta_title` text,
	`meta_desc` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pages_slug_unique` ON `pages` (`slug`);
--> statement-breakpoint
CREATE UNIQUE INDEX `pages_slug_idx` ON `pages` (`slug`);
--> statement-breakpoint

-- Default pages
INSERT INTO `pages` (`title`, `slug`, `content`, `sort_order`, `is_published`) VALUES
('About Us', 'about-us', '<h1>About Us</h1><p>Welcome to OneStation, your ultimate destination for free online games. We are passionate about bringing the best gaming experience to players around the world.</p>', 1, 1),
('Contact Us', 'contact-us', '<h1>Contact Us</h1><p>Have questions or feedback? We would love to hear from you. Please reach out to us at <a href="mailto:contact@example.com">contact@example.com</a>.</p>', 2, 1),
('Privacy Policy', 'privacy-policy', '<h1>Privacy Policy</h1><p>Your privacy is important to us. This Privacy Policy explains how we collect, use, and protect your personal information when you use our website.</p><p>We do not sell or share your personal information with third parties.</p>', 3, 1),
('Terms of Use', 'terms-of-use', '<h1>Terms of Use</h1><p>By accessing and using OneStation, you accept and agree to be bound by the terms and provision of this agreement.</p><p>You agree to use this website only for lawful purposes and in a way that does not infringe the rights of others.</p>', 4, 1),
('Copyright Infringement Notice', 'copyright-infringement', '<h1>Copyright Infringement Notice Procedure</h1><p>If you believe that content on our website infringes your copyright, please submit a notice to us containing the following information:</p><ul><li>Your contact information</li><li>Identification of the copyrighted work</li><li>Identification of the infringing material</li></ul>', 5, 1);
