# How to update news, events, photos and the parent list

You need the hosting **File Manager** (or FTP) and a plain text editor such as Notepad. Before you change a file, download a copy to keep as a backup.

## Add a news story

### 1. Prepare the photo
- Use a photo the school has **consent** for. Never put a child's name in the file name or description.
- Open <https://squoosh.app>, drop the photo in, set the width to **960**, choose **WebP**, and download it. This also removes location data.
- Name it in small letters with dashes, for example `sports-day-2027.webp`. Use a **new name every time**, because browsers remember old pictures for a year.
- Upload it to `assets/img/`.

### 2. Add the story to the list
Open `data/news.json`. Copy one whole story, from `{` to `},`, and paste it at the top, just after the first `[`. Then change the text:

```json
{
  "slug": "sports-day-2027",
  "title": "Sports Day 2027",
  "date": "2027-03-12",
  "category": "Sports",
  "image": "/assets/img/sports-day-2027.webp",
  "imageAlt": "Pupils running a relay race on the school field",
  "summary": "One short sentence for the card.",
  "body": ["First paragraph.", "Second paragraph."]
},
```

- `slug` is the web address: small letters, numbers and dashes only.
- `date` is year-month-day. Leave it as `""` if unknown; the site then shows "[TO CONFIRM: date]".
- `category` must be one of: `School life`, `Sports`, `Inclusion`, `Events`, `Notices`.
- No photo? Use `""` for `image` and `imageAlt`.
- Every story needs a comma after its `}`, **except the last one**.
- Check your work: paste the whole file into <https://jsonlint.com>. It must say "Valid".

### 3. Make the story's own page
1. In `news/`, copy the folder `cultural-day-festival` and rename the copy to your `slug`.
2. Open `index.html` in the new folder. Use Find and Replace:
   - `cultural-day-festival` → your slug
   - `Cultural Day Festival` → your title
   - `A day to celebrate culture at Hill Prep` → your summary
3. Find `<article` and replace the photo and paragraphs. Replace `<span class="confirm">[TO CONFIRM: date]</span>` with the date.
4. In the line with `"@type":"NewsArticle"`, add the date after the headline: `"datePublished":"2027-03-12",`

In a hurry? Every story in the list also works at `/news/article.html?slug=your-slug`. The card links to the story's own page, so do step 3 before you tell people.

### 4. Tell Google
Open `sitemap.xml`, copy one `<url>…</url>` line and change the address.

### 5. Check
Open `/news/` on your phone. Tap the new card, check the photo, and read the story once more.

## Add an event or term date

Open `data/events.json`. It starts as `[]`. Put events between the brackets:

```json
[
  {
    "title": "Open Day",
    "date": "2027-01-23",
    "start": "09:00",
    "end": "12:00",
    "place": "School hall",
    "type": "Open day"
  },
  { "title": "Term 1", "date": "2027-02-01", "endDate": "2027-04-30", "type": "Term dates" }
]
```

(These dates are examples only.) `type` is one of: `Term dates`, `Open day`, `Sports`, `Event`. `start`, `end`, `endDate` and `place` can be left out. Past events disappear by themselves. "Term dates" and "Open day" also show on Admissions.

## Add a gallery photo

Prepare two sizes (480 and 1440 wide), upload both, then add to `data/gallery.json`:

```json
{ "thumb": "/assets/img/choir-480.webp", "full": "/assets/img/choir-1440.webp", "alt": "The choir singing at assembly", "categories": ["Music & Drama"] }
```

Categories: `Classroom`, `Special Needs Centre`, `Sports`, `Swimming`, `Music & Drama`, `Culture`, `Campus`.

## Remove a photo quickly

Delete its entry from `data/gallery.json` and delete the files from `assets/img/`. If it is also on a page (see `photo-inventory.md`), ask BlacTec to replace it there.

## Get the parent updates list

1. In File Manager, open `hps-private/logs/`, which is **next to** `public_html`, not inside it.
2. Download `updates.csv` and open it in Excel. Numbers starting with + have a `'` in front, which stops Excel treating them as formulas. Remove it when you copy a number.
3. For WhatsApp, add the numbers to a **broadcast list**, not a group, so that parents cannot see each other's numbers.
4. When someone asks to stop, delete their row and remove them from the broadcast list the same day.
5. Keep the file private, and delete your downloaded copy when you finish.
