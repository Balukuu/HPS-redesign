# QA report

Tested on 3 December 2026 on a local PHP 8.4 server in headless Chrome, with a local mail catcher. Screenshots at 360, 768 and 1440 px for Home, Admissions, Therapy & Support and Contact are in `screenshots/`.

**Done** = tested and passed. **After upload** = cannot be tested until the site is on the real server. **Not done** = needs a tool or device that was not available.

## Audit promises

| # | Check | Result |
|---|---|---|
| 1 | No "Door to Door", "home care" or "public health" | Done: searched all HTML, JS and JSON |
| 2 | Footer shows the school's mission, vision and values | Done |
| 3 | Pledge form sends; no payment UI | Done |
| 4 | Application sends with a reference number | Done (`HPS-2026-0001` format) |
| 5 | Contacts come from `site-config.js` | Done. Two plain copies are needed for visitors and search engines without JavaScript: the footer `<noscript>` and the Home page JSON-LD. |
| 6 | Contact form, map on click, call and WhatsApp links | Done in the browser. Real phone: **after upload** |
| 7 | Lighthouse 90+, LCP under 2.5 s | **After upload.** Local figures are below. |
| 8 | Facts match the brochure; age calculated | Done |
| 9 | News and events from JSON, static article pages, guide | Done. Events were tested with sample data. The real file is empty until the school gives dates. |
| 10 | Every service described, "Ask about this" pre-fills | Done (pre-fill tested for speech therapy) |
| 11 | One H1 per page, alt on every image | Done: 21 of 21 pages |
| 12 | No dead links, clear footer, crisp logo | Done: every internal link, anchor, image and icon resolves. External social links were not checked. |

## Forms

| Check | Result |
|---|---|
| All 6 forms with valid data | Done: accepted, emailed and logged |
| Empty or invalid data | Done: stopped, with a focused list of errors |
| Wrong file type, over 5 MB, more than 3 files | Done in the browser. The server also refused a PHP file renamed `.pdf`. |
| Forced mail failure | Done on the contact form (all six share the same code): no success message, answers kept, phone and WhatsApp shown. Failed sends do not use up the hourly limit, up to 20 (tested). They do leave gaps in the reference numbers, on purpose. |
| Confirmation email, right inbox, CSV log | Done. Topic routing was tested for therapy. |
| Honeypot, speed check, token, rate limit | Done: all refused as designed |
| Details of a child's needs stay out of the log | Done |
| Real SMTP account | **After upload** |

## Design and accessibility

| Check | Result |
|---|---|
| No sideways scrolling at 320, 768 and 1280 px | Done: 20 pages at each width |
| Tap targets at least 44 px | Done for buttons, fields, menus, footer links and questions, at 320 px. Links inside sentences and the breadcrumb are smaller, which WCAG 2.2 AA allows. |
| Menu and gallery: focus goes in and returns | Done |
| Easy read works and is remembered | Done |
| Reduced motion | Screenshots were taken with it on: everything visible, final numbers shown, marquee static |
| Full keyboard walkthrough, screen reader | **Not done:** needs a person |
| axe or WAVE | **Not done:** not available here. A custom check covered headings, labels, descriptions, IDs and alt text. |
| Safari iOS, Firefox, Samsung Internet | **Not done:** only Chrome was available |
| Counters, marquee and view transitions in motion | **Not done by eye:** please watch them once in a normal browser |

Contrast, calculated from the hex values (needs 4.5, or 3 for field borders):

| Pair | Ratio |
|---|---|
| White on red button `#C4161C` | 6.0 |
| White on crest blue `#17479D` | 8.7 |
| Red words on white / on pale blue | 6.0 / 5.2 |
| Body text on pale blue | 14.5 |
| Home headline and crest-blue button text on pale blue | 9.9 / 7.4 |
| Help text on white | 8.1 |
| Yellow on navy | 14.9 |
| Field border on white | 4.2 |

White on the crest's own red (`#ED1C24`) is only 4.4, so buttons use a slightly darker red.

## Performance (local, not a Lighthouse score)

Measured before the Home hero was redesigned. The photo files are the same, but measure again after upload.

| Measure | Result | Budget |
|---|---|---|
| Home, first view, 412 px at 2.6× density | 263 KB | |
| Home, scrolled to the end | 901 KB, before text compression | 1 MB |
| All JavaScript, gzipped | 10.7 KB | 40 KB |
| Layout shift | 0.001 | 0.1 |
| LCP | 0.3 s, unthrottled on the local machine, so **not** comparable with the 4G target | 2.5 s |

## After upload

- [ ] PageSpeed Insights (mobile) for Home
- [ ] `.htaccess`: the five old addresses redirect, HTTPS works, `/forms/.env` and `/forms/lib/` are refused. Apache was not available locally, so none of these rules has been run.
- [ ] securityheaders.com
- [ ] Google Rich Results Test. The JSON-LD is valid JSON, but Google's test has not been run.
- [ ] Share a link on WhatsApp and Facebook
- [ ] Send each form once and check the inbox and spam folder

## Design review (apple-design skill)

A website gets Apple's principles and foundations, not its native app conventions.

- **Thesis:** every child belongs in the same picture. **Signature:** the brochure's thick-ringed circles, which become the pathway diagram with one gold dot.
- **Applied:** `accessibility.md` › Mobility (control size and spacing), `color.md` › Inclusive color, `buttons.md` › Style, `entering-data.md` › Best practices, `materials.md` › Liquid Glass (blur only on the sticky header), `motion.md` › Best practices, `inclusion.md` › Accessibility.
- **Trade-off:** `typography.md` › Conveying hierarchy advises few typefaces. The brief asks for three, so Barlow Condensed appears only on the hero label, the marquee and date tiles.
- **Home hero (redesigned):** one ring holds the children, with no shading or text over them. The headline's full stop is the pathways' gold dot. The dot settles once on load, and stays still with reduced motion or Easy read. Checked at 320, 375, 900, 1024, 1366, 1440 and 1920 px, and with Easy read at 375 and 1440: no sideways scrolling.

## Where the build differs from the brief

| Brief | Built | Why |
|---|---|---|
| Site files at the folder root | Inside `public_html/` | Uploading the root would publish the original photos and these documents |
| Example titles for Home, Therapy & Support and Learning | Shorter wording | The Home and Therapy examples are over the brief's own 60-character limit |
| One-to-one photo on Home | Not used | Section 3 forbids it without consent |
| `animation-timeline: view()` | IntersectionObserver only | Scroll-linked animation plays backwards on scroll-up. The brief asks for "played once". |
| Map preview image of the area | A branded panel with the address | No licensed map image was available, and a drawn map could mislead |
| One-year cache for all assets | Images, fonts and CSS only. Scripts are checked each time. | So that a changed phone number shows at once |
| Motto in the crest's words | "Excel Through Integration!" as briefed | The crest says "Thru": question 2 for the school |
| Seed stories with dates | "[TO CONFIRM: date]" | No dates were available |
