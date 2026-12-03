# Hill Preparatory School website

Plain HTML, CSS and JavaScript, plus one PHP file for the forms. No build step.

```
public_html/   the website: upload the CONTENTS of this folder
docs/          documents for the school and BlacTec: do not upload
Images/        the school's original photos: do not upload
```

## Before launch

Work through section 1 of `docs/questions-for-school.md`: photo consent, altered-looking campus photos, the security certificate, inboxes, and the two legal pages. Search **every file** in `public_html/` for `TO CONFIRM` to find every open item. Some are in the scripts (`site-config.js`, `forms.js`, `news.js`), not the HTML.

## Deploy to BlacTec Cloud

1. Back up the current website.
2. Upload everything inside `public_html/`, **including the hidden files** `.htaccess`, `.user.ini` and `forms/.htaccess`.
3. Choose PHP 8.1 or newer, with `fileinfo`, `mbstring` and `openssl` on.
4. Install a valid SSL certificate **before** visitors arrive. `.htaccess` forces HTTPS, and browsers remember that for a year.
5. Set up the forms (below).
6. Finish the "After upload" list in `docs/qa-report.md`.

The site must sit at the top of the domain, because addresses start with `/`. Opening the files by double-click will not work. To preview:

```
php -S localhost:8000 -t public_html
```

## Set up the forms

1. Copy `forms/.env.example` to `forms/.env`.
2. Fill in the SMTP details, `MAIL_FROM` and `INBOX_DEFAULT`.
3. Add an inbox for each form if you want them separate. Empty lines use `INBOX_DEFAULT`.
4. `STORAGE_DIR` can stay empty. The server then uses `hps-private/` **next to** `public_html`, for logs, uploads and the reference counter. Never place it inside `public_html`.
5. Open `https://hillprepschool.ac.ug/forms/.env`. It must be refused.
6. Send each form once.

Until `.env` is filled in, forms tell visitors the message was not sent and offer phone and WhatsApp.

`RATE_LIMIT` is 5 messages an hour per internet address. Many phones in Uganda share one address, so raise it if real parents are refused. Messages that fail because of our email service do not count, up to 20 an hour.

Uploaded reports and CVs stay in `hps-private/uploads/`. Delete them on the schedule the school sets. Nothing deletes them automatically.

## Change contact details

Edit `assets/js/site-config.js`. Every page follows. Then update the plain copies:

- the `<noscript>` line in the footer of every page (find and replace across files)
- the `application/ld+json` line in `index.html`
- `SCHOOL_PHONE` in `forms/.env`

## Change the header, footer or styles

- The header and footer are identical on every page, between `<!-- HEADER START -->` / `<!-- HEADER END -->` and `<!-- FOOTER START -->` / `<!-- FOOTER END -->`. Replace the block on every page.
- For styles, save `assets/css/main.v2.css` under a new name (`main.v3.css`) and replace `main.v2.css` in every page. Browsers keep the old name for a year.
- The part between `CRITICAL START` and `CRITICAL END` is also inlined in each page for speed. The full stylesheet wins, so a page still looks right if the inline copy is older. Update it when you can, to avoid a flicker.

## News, events, gallery and the parent list

See `docs/how-to-update-news.md`.

## Third-party parts

PHPMailer 6.9.3 (LGPL 2.1, licence in `forms/lib/PHPMailer/`). Fonts: Bricolage Grotesque, Atkinson Hyperlegible and Barlow Condensed (SIL Open Font License), served from the site itself.
