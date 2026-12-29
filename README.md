# School CMS – dynamic school website with admin panel and on-page editing

Next.js 14 (App Router) · blue & green theme · MongoDB (Mongoose) · Tailwind CSS · JWT cookie auth.
Every page, notice, photo, menu item and setting is stored in the database and editable without redeploying.

## What's included
- **Public site:** homepage (hero slider, welcome, Leadership messages (any number of leaders), stats, notices, academic calendar, events, news, gallery, toppers, teachers, Facebook feed, admission CTA, contact + map), About, messages, notices (search, archive, PDF), gallery (albums, lightbox, video), admission enquiry (reference number, e-mail, status tracking), teachers, staff, mandatory documents (14 categories), toppers, events, academic calendar (+ `.ics` feed), contact, global search, WhatsApp button, cookie notice, privacy / terms, sitemap and robots.
- **Edit Website mode:** sign in, open any page with `?edit=1` (or "Edit website visually" in the admin sidebar). Click any section to edit it in a side panel; drag to reorder; hide/show, duplicate, delete, add new sections; change background, alignment and spacing; preview desktop / tablet / mobile; Save draft → Publish.
- **Admin panel (`/admin`):** dashboard, pages, banners, Chairman/Principal, notices, gallery (multi-upload, video links, covers), events, calendar, news, toppers, teachers, staff, documents, admission and contact inboxes (status, remarks, CSV export), navigation, footer, SEO, Facebook, users and roles, backup/restore, activity log.
- **Approval workflow:** Content Editors' changes become *pending requests*; an Administrator reviews a before/after view and approves or rejects. Administrators and Super Admins publish directly.
- **Version history:** every published change is stored; restore an earlier version from *Version history*.
- **Roles:** Super Admin, Administrator, Content Editor, Admission Manager (permissions editable per role under *Users & roles*).

## Theme
Brand colours are set in `tailwind.config.cjs`. The colour scales are still *named* `navy` (= brand blue) and `gold` (= brand green) so existing components recolour in one place; change the hex values there to re-theme the whole site. The homepage shows the **Notice Board beside the banner slider**, then a **News + Upcoming events** block, followed by quick-link tiles. An already-seeded site keeps its old order: in Edit Website mode use *Add section → News + Upcoming events* and drag it up.

## Requirements
Node 20+, MongoDB 6+ (local, Docker or Atlas).

## Quick start
```bash
cp .env.example .env.local        # set MONGODB_URI, JWT_SECRET (32+ random chars), SITE_URL
npm install
npm run seed                      # demo content + first Super Admin; the password is printed ONCE
npm run dev                       # http://localhost:3000   admin: /admin/login
```
`npm run seed` refuses to run on a database that already has users (`-- --reset` wipes everything – fresh installs only). Set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` to choose the first login; otherwise the email is `admin@example.com` and the password is random. You must change the password at first sign-in. Add or reset users later with `npm run create-admin -- --email you@school.org --name "Name" --role admin`.

The demo images in `public/demo/` are placeholders; replace them from the admin panel with real photographs, and replace the demo text (names, address, phone, legal pages).

## Production
Docker: `cp .env.example .env` (set JWT_SECRET, SITE_URL, SMTP…) → `docker compose up -d --build` → `docker compose run --rm app npm run seed`.
Without Docker: `npm ci && npm run build`, then `pm2 start ecosystem.config.cjs`. Put nginx in front (`deploy/nginx.conf`) and add HTTPS with certbot. Production refuses to start with a weak `JWT_SECRET`. Keep MongoDB private (bind to localhost or an internal network, enable auth).

## Configuration (`.env`)
| Variable | Purpose |
|---|---|
| `MONGODB_URI`, `JWT_SECRET`, `ENCRYPTION_KEY`, `SITE_URL` | core; ENCRYPTION_KEY protects the stored Facebook token |
| `UPLOAD_DIR` | local upload folder (mount a persistent volume) |
| `CLOUDINARY_*` | if all three are set, uploads go to Cloudinary (not tested here) |
| `SMTP_*`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | enquiry e-mails; with no SMTP host they are printed to the server log |
| `INSECURE_COOKIES=true` | only for testing over plain HTTP |
| `SITE_TZ` | calendar "today" (default Asia/Kolkata) |

## Facebook feed
Admin → *Facebook integration*. Enter the Page ID and a **long-lived Page access token** (needs `pages_read_engagement` and `pages_show_list`, Graph API v21). The token is encrypted in the database and used only on the server; it is never sent to the browser. If the token is missing or expired, visitors see Facebook's official Page plugin instead, and the admin screen shows the error. Use *Test connection* after saving.

## Backups
- *Admin → Backup & restore* downloads a full JSON export; restoring takes a safety backup first and needs you to type `RESTORE`.
- Scheduled: `0 2 * * * cd /path/to/app && npm run backup` (writes gzip files to `BACKUP_DIR`, keeps the newest 14).
- **Uploaded files are not inside the JSON backup** – also back up `UPLOAD_DIR` (rsync / volume snapshot), and MongoDB itself (`mongodump`) if you can.

## Security notes
bcrypt (cost 12) passwords with lock-out after repeated failures; httpOnly SameSite cookies; sessions re-checked against the database on every request; role-based access on every API route; server-side validation and HTML sanitising; upload type/size checks by file signature (SVG uploads refused); same-origin checks; rate limiting (in-memory, per server process – use a shared store if you run several instances); self-hosted math CAPTCHA + honeypot on public forms; security headers; activity log of logins and edits. Behind a proxy, make sure it **overwrites** `X-Forwarded-For` (the sample nginx config does).

## Tests
`npm test` runs logic tests that need no database (sanitising, CSV, CAPTCHA, permissions, encryption).

## Theme & appearance (admin)

**Admin → Site settings → Theme & appearance** lets a Super Admin / Administrator change the whole website look without code:
five presets (Blue & Green default, Navy & Gold, Plum & Teal, Forest & Amber, Maroon & Sky), custom primary/accent colours
(light and dark shades are generated automatically), heading/body fonts (safe system font stacks, no external requests) and
corner style (sharp / rounded / extra round), with a live preview and *Reset to default*. Saved changes are versioned.
Implementation: Tailwind colours and radii read CSS variables (`src/app/globals.css`), and `src/lib/theme.js` injects overrides in the root layout.

## Academic calendar

The homepage section and `/academic-calendar` show a filterable list beside a month picker; public Events are merged in,
and the `.ics` feed includes them too.

## Academic session, calendar import & clean-up
- **Current session only:** Settings → General → *Current academic year* (e.g. `2026-27`) with *Session starts in* (default April). The public site then shows only that session's calendar, events, notices, news, gallery albums and toppers (by date; toppers by their academic-year field). Direct links to older items still open. Untick *Show only the current session* to turn it off.
- **Admin calendar** (`/admin/calendar`): month grid. Click a date to add an entry, click an entry to edit, drag an entry to another date. Events from the Events module show read-only. The *List* tab is the old table view.
- **Excel import:** *Import from Excel* on that page. Download the template (Date, End date, Title, Type, Description), upload, check the row-by-row preview, then import. Existing rows with the same title and date are skipped; optionally replace the session's entries. Importing needs the *Publish directly* permission. `.xlsx` only.
- **Data clean-up** (`/admin/cleanup`, permission *Data clean-up*, Super Admin by default): pick modules and a date range, preview the counts, type DELETE. A full backup is written first; uploaded image/PDF files stay on disk.
- **Table cell links:** in a Table block press the 🔗 beside any cell to link it to a page, a URL, an e-mail address or an uploaded PDF.

## Alumni & Student council
- **Alumni** (`/alumni`, admin → Alumni): profile cards with batch, profession, city and round social icons (LinkedIn, Facebook, Instagram, YouTube, X, website; web addresses only). Visitors can search and filter by batch. Tick *Feature at the top* for a spotlight card.
- **Join / update form** (`/alumni/join`): public, with captcha and rate limit. Entries are saved **hidden**; the admin gets an e-mail and approves them by ticking *Approved* in Admin → Alumni (filter *Submitted on the website*). E-mail and phone stay private.
- **Student council** (`/student-council`, admin → Student council): each member has a session (e.g. `2026-27`), category (Seniors / Middle / Juniors / Whole school), post, name, class and photo. Tick *Show as a large feature card* for Head Boy / Head Girl. The current session shows by default, with category tabs and a session dropdown for earlier councils.
- Both have their own permissions (Content Editor gets them by default) and are included in backup/restore. Add them to the menu under Admin → Navigation.

## Awards & achievements

Admin → Content → **Awards & achievements** (category, level, medal, year, awardee, photos; *Featured* and *Show on the homepage* flags).
Public pages: `/achievements` (featured banner, year/level/category filters, Cards ⇄ Timeline) and `/achievements/<slug>`.
Add the **Awards & achievements** section to the homepage from the page editor (statistics are counted automatically).

## Layout & table blocks

In the page editor, **Add section → Layout → Container (rows & columns)**. Each row has 1–4 columns (equal, ⅔/⅓, ⅓/⅔ or ¼/½/¼), and each column holds blocks:
text, heading, image, button, **table** (4 styles, paste from Excel, ₹ / badge / colour-dot cells), alert banner, info cards, rules list and sanitised raw HTML
(scripts and event handlers are stripped; YouTube, Vimeo and Google Maps iframes are allowed).
The seed creates a demo `/fee-structure` page built only from these blocks. An already-seeded site keeps its old pages: add the new sections by hand.

## Header menu design

Theme & appearance → **Header menu design**: Classic three-tier (default), Compact single row, or Centred logo. Switches for a sticky menu,
the top contact bar, the search button and the call-to-action button (text and link), with a live preview.

## Hero banner designs

Theme & appearance → **Homepage hero banner design**: Classic, A (photo overlay + floating notice card), B (split slider + notice panel), C (photo hero + tabbed notice card).
A hero section can override the site default from its own settings. Per-banner extras (tag, paragraph, second button) are under Banners;
notices in the **Circular** category appear on the Circulars tab of design C.


## Hero banner: clear photo + bottom caption
Theme settings → *Homepage hero banner design* has **Banner look** (clear photo with the caption fading in at the bottom, or the classic dark overlay) and **Frame height** (wide 21:9, standard 16:9, tall 4:3). Each Hero section can override both in Edit mode. Photos always fill the slide; on each banner, **Photo position on the slide** lets you click the important area and zoom (100–200%) so faces stay in view on every screen. Recommended banner size: 1920 × 800 px.

## Alumni roles and profile pages
Each alumnus can have a **Role** (President, Vice President, Secretary, Joint Secretary, Treasurer, Executive Member, Member, Associate, Patron / Honorary) and a **Term**. The role list is editable in Settings → General (*Alumni association roles*). Roles appear as a badge on the photo, there is a Role filter on `/alumni`, and every alumnus has a profile page at `/alumni/<name>` with story, achievements, social pages and batch-mates. Roles can only be set by admins; the public join form cannot set them.

## Adjusting images (focus + zoom)
Every image upload (admin forms and the on-page editor) has an **Adjust** button: click the important part of the photo, set the zoom, and check previews as round avatar, square, portrait, card and wide banner. Gallery photo lists in forms and album photo tiles have a per-photo Adjust too, and the panel warns when a photo is small. Logo, favicon and social-share images are never cropped, so they have no Adjust. The position is stored inside the image address (`…/photo.webp#f=30,35,135`), so no database changes are needed, old data is unaffected, and backups carry it. Older banners that used the separate "Photo position" field keep working until they are re-saved.

### Image frames
In the Adjust panel you can also pick the **frame** an image is shown in: Auto, Round, Square 1:1, Portrait 3:4, Card 3:2, Wide 16:9, Banner 21:9 or a custom ratio. By default the frame applies on the image's own page (teacher, leader, news article, event, award) while fixed-shape cards keep their layout and use the focus and zoom; tick *Use this frame everywhere* to force it on every appearance. The choice is part of the image address (`…#f=30,35,120,portrait,all`). Banners and gallery photos have no frame row (the hero frame height setting and the gallery grid decide their shape).

## Tenders
Admin → **Tenders** holds each tender: number, category, rich-text details, dates and times (published, last date for pre-bid queries, closing, opening), estimated value / EMD / fee, many documents (PDF, Word, Excel), dated **corrigenda**, and the **result** (Awarded with awardee, amount and notice, or Cancelled). The status (Upcoming, Open, Closed) follows the dates automatically; only Awarded and Cancelled are set by hand. Tenders use the normal approval workflow, version history and activity log.

Public pages: `/tenders` (tabs Open / Upcoming / Closed / Awarded / All, search, category; past tenders follow the academic session) and `/tenders/<name>`. Open tenders show a **pre-bid query / expression of interest** form (captcha protected; no price bids are collected). Submissions arrive in Admin → **Tender queries** with status, remarks and CSV export, and the admin is emailed. A **Latest tenders** section can be added to any page in the page builder, and tenders appear in site search and the sitemap.

## Careers
Admin → **Careers (vacancies)** holds each opening: post, department, type, posts, qualification, pay, rich-text description, publish date, last date **and time**, optional notification PDF. Status (Upcoming / Open / Closed) follows the dates. Public pages: `/careers` (open / closed, search, department), `/careers/<name>` with an **Apply online** form (CV as PDF or Word, up to 5 MB, captcha, duplicate guard) and `/careers/general-application` for walk-in CVs. A **Current openings** section can be added in the page builder.

Applications land in Admin → **Job applications**: filter by vacancy or status (New, Shortlisted, Interview, Selected, Rejected), remarks, **Export to Excel (CSV)**, and an optional email to the candidate when you change the status. CVs are stored privately (not reachable by URL; with local storage they are served only to signed-in staff with the permission, and downloads are logged). With Cloudinary storage CVs use an unlisted link instead. Tick the `careers` and `job_applications` permissions for non-super-admin roles. Clean-up can delete old applications and their CVs.

Vacancy alerts and the 3-day HR reminder use the same cron: `curl -fsS -H "x-cron-key: $CRON_SECRET" https://your-site/api/cron/careers` (hourly).

**Email alerts and closing reminders** need a scheduled call. Set `CRON_SECRET` in `.env`, then add to the server's crontab (hourly):

    0 * * * * curl -fsS -H "x-cron-key: YOUR_CRON_SECRET" https://yourdomain/api/cron/tenders

It emails subscribers once per newly published open tender (every mail has a signed unsubscribe link) and emails the admin once when a tender closes within 3 days. Without `CRON_SECRET` the endpoint is switched off. Tender documents may be PDF, .doc/.docx or .xls/.xlsx (up to 15 MB); Word and Excel files are always served as downloads.

## Tracking applications
Every admission application, contact message, tender query / expression of interest and job application gets a random **tracking number** (`ADM-…`, `MSG-…`, `TQ-…`, `JOB-…`), shown on the confirmation screen and in the confirmation email. Visitors open `/track` (also linked in the footer), type only the number, and the system recognises the type from its prefix. They see the status steps, the updates the school chose to show, and can **reply** to questions from the school (up to 10 replies; replies are emailed to the admins and appear in the record's history as "Applicant reply").

In each Admin inbox, a follow-up remark is private unless you tick **Show this remark to the applicant**. Ticking **Email the applicant about this status** sends the new status, the visible remark and the track link. Tender queries also have **Post this text as a public corrigendum**. Records created before this feature get a tracking number the first time staff open them, so the office can give it to the applicant.

Security: numbers are random (about 10^12 combinations), lookups are captcha protected and rate limited, a wrong number always gets the same message, and the track page shows only the applicant's first name, the post / class / subject, the status and the school's visible remarks.

## Per-device display settings

Every section's **Layout & style** tab, every container row and every block inside a container has Desktop / Tablet / Mobile controls
(Mobile < 640px, Tablet 640–1023px, Desktop ≥ 1024px): show/hide, spacing, alignment, width, text size, row columns per device,
reverse column order on mobile, full-width buttons on mobile, and hero image frame height. The settings are stored as plain fields
and rendered as static Tailwind classes (no JavaScript, no flicker). In Edit mode hidden sections stay visible with a "Hidden on …" label.
Use the 🖥/💻/📱 buttons in the style tab to preview the saved draft at each width. Code: `src/lib/screens.js`.

## Help & tutorials

Admin → **Help & tutorials** (`/admin/help`): illustrated step-by-step chapters for every module with numbered-pin mock screens, role filter (Editor / Admission / Administrator / Super Admin), search, FAQ + glossary, "Try it" buttons and Print / save as PDF. Edit the text in `src/lib/helpContent.js`.
