# Mammoth CRM

Clients, estimates, invoices, jobs, crew time, routes, and bookkeeping for Mammoth Tree Service.
Plain HTML, CSS, and JavaScript. There is nothing to install or build.

**Open it:** https://mammothtree.github.io/mammoth-crm/

## Live on GitHub

- **App:** https://mammothtree.github.io/mammoth-crm/ (repository `MammothTree/mammoth-crm`, published with GitHub Pages). It holds only the app code, never client data.
- **Data:** the private repository `MammothTree/mammoth-crm-data` holds your CRM data (`data/crm-data.json`) and job cam photos and videos (`media/`).

### Connect a device (once per phone or computer)

1. Open the app address above. On phones, install it (iPhone: Safari → Share → Add to Home Screen; Android: Chrome → Install app).
2. Go to **Integrations → GitHub backup & sync** and select **Create an access key on GitHub**. Choose *Only select repositories* → `mammoth-crm-data`, set **Contents** to *Read and write*, and generate it.
3. Paste the key and select **Connect this device**. One key can be used on every device.

After that, each device gets the latest data when it opens, sends changes a few seconds after saving, and backs up new photos and videos automatically (up to 50 MB each). If two devices change data while offline, the app asks which copy to keep instead of overwriting. Anyone with the key can see all data, including bookkeeping, so for crew members who shouldn't, use **Phone app → Send a crew member their day**.

GitHub asks to keep a repository under about 5 GB. Integrations shows how much you're using.

### Updating the app

Edit the files, then in **GitHub Desktop** commit and select **Push origin**. GitHub Pages republishes in about a minute, and installed phones pick up the update the next time they open the app.

## What's inside

### Business

| Tab | What it does |
|---|---|
| **Field assistant** | From the job site, talk or type the job (homeowner, phone or email, address, scope) and attach a video or photos. It reads back "Here's what I have" with the client, priced lines from your price book, add-ons, crew hours, and questions to confirm. You fix anything, then **Create the estimate**: the client is added (or matched by phone or email), the estimate and deal are saved, and the media goes into a new Job cam folder. With `AI_KEY` in the Mammoth Connector's Script properties (connector v5), the AI reads everyday wording and looks at the photos and video frames. Without it, a basic reader picks out contact details and the price book items it recognizes. |
| **Sales hub** | A time bar (this month, last month, quarter, year to date, last 12 months, last year, or custom dates) controls the KPIs: revenue paid, outstanding, estimates, and close rate, each compared with the previous period. It also shows profit on jobs won, the sales goal growth rings, upcoming jobs, follow-ups, and recent activity. **Sales goal** sets your annual goal with seasonal monthly targets. |
| **Leads** | Drag-and-drop deal board: New Lead → Site Visit → Estimate Sent → Negotiating → Won / Lost. The deal window holds crew, start time, job length, deposit status, payments, job cost, the invoice, and **Files & contract** (attach signed contracts, permits, PDFs, or documents; backed up to the private data repository with the job photos). |
| **Clients** | Client list with lifetime value. **Import clients** brings in a list pasted from Google Sheets, or a CSV or Excel file. Columns are matched automatically and existing clients are skipped or have missing details filled in. Each client card shows deals, estimates, invoices, notes, and activity. |
| **Estimates** | Price book items, add-ons (cranes, subs, rentals), crew hours, equipment, and site difficulty. Shows your real cost and margin, and prints with your logo. Set a deposit to book the job (% or dollars, default in Settings); the printout shows the deposit, the balance due on completion, and your Pay online link. **Request the deposit** writes the text or email and records the deposit when it arrives. Flat-priced jobs leave "Bill crew time" off, so hours only drive your cost. |
| **Invoices** | Turn finished jobs into invoices, record partial or full payments (deposits already paid are subtracted), print with a "Paid" stamp and a Pay online link, copy a payment reminder with the link, or void an invoice. |
| **Job cam** | Photo and video folders per job, with status and before, during, or after labels. Backed up to GitHub when a device is connected. |
| **Job cost** | Estimated cost compared with actual cost (tracked crew time + an overhead share + job expenses). Flags jobs that ran over budget. |
| **Time tracking** | Clock in and out (one person or a whole crew), weekly timesheet, labor cost, overtime, and importing hours texted from crew phones. |
| **Calendar** | Month and week views of jobs, estimate visits, and events. Drag to reschedule, filter by crew. |
| **Partner finder** | Finds the top 25 landscapers, fence companies, pool builders, home builders, developers, and concrete companies (or any category you add) near you on Google Maps, ranked by rating and review count. Runs a contractor-rate outreach campaign: status, follow-ups, notes, one-tap call/text/email with your offer message, and partners become commercial clients. Uses the Google API key from Integrations. Per Google's terms, the campaign saves only each business's Google ID, name, and your notes; phone, website, and ratings load live. |
| **Route planner** | A street map with numbered, labeled stops and the route along real roads. It shows nearby jobs you could add, the best order for each person's day, miles, drive time, fuel cost, and savings, and opens the route in Google Maps. |

### Tools

| Tab | What it does |
|---|---|
| **Bookkeeping** | Its own PIN. Import bank and card files (CSV, QFX, or OFX). Transactions are sorted into categories automatically, duplicates are skipped, and your own rules are learned as you go. View any week, month, quarter, year, or custom range, then download a profit & loss (PDF or spreadsheet) and all transactions for your accountant. |
| **Overhead & pricing** | Overhead, a rate card (per crew-hour, person-hour, half day, full day, week), rate history, the **Price a job** calculator, your add-ons list, and your price book. |
| **Templates** | Emails, texts, and contract terms with merge fields such as `{{customer.firstName}}`, `{{invoice.balance}}`, and `{{company.reviewLink}}`. |
| **SEO autopilot** | Weekly audit of mammoth-tree.com (titles, headings, links, canonical tags, structured data, indexing), Google Search Console and Analytics numbers, rankings by town and service, opportunities ranked by dollar value using your CRM's close rate and average job, service and town page drafts, and an approval workflow with publishing steps, change history, and rollback. See below. |

### Account

| Tab | What it does |
|---|---|
| **Training** | 18 lessons in the order a job happens (clients → leads → estimates → sending & approval → scheduling → photos → time → invoices → profit, plus owner tools). Each has a narrated walkthrough that plays on the real screens (the device reads it aloud and highlights each part), practice tasks, and a quick quiz; passing marks the lesson Mastered. Progress is kept per person and synced, with a team progress table. **Our videos**: add your own screen recordings (up to 50 MB, backed up to GitHub) or YouTube/Loom/Google Drive links to any lesson. |
| **Branding** | Business profile, logo, colors (presets, custom, or pulled from your logo), heading style, and yard address. |
| **Integrations** | GitHub backup & sync, a website request form (free Google Sheets connector), Square online payments (free Apps Script connector) and CSV import, Google reviews (with your API key), and Yelp tracking. |
| **Phone app** | The web address with a QR code, install steps, crew view, sending a crew member their day, and importing their hours. |
| **Settings** | Defaults, crew and roles, PIN lock, backups, and clearing the demo data. |

## SEO autopilot

Everything is free and works on the Squarespace Basic plan. Setup steps are on the **SEO autopilot → Setup** tab.

- **SEO connector:** a Google Apps Script in a Google Sheet called "Mammoth SEO". It runs on Google's servers, so it can crawl the website, read Search Console and Analytics (read-only), and run the audit every Monday even when no device is open. Results are stored in hidden tabs of that sheet.
- **No automatic website edits:** Squarespace has no public API for pages, blog posts, or SEO fields, so the CRM never edits the site. Every change is a draft → you approve → you paste it in using the copy-ready text and steps → the next audit confirms it's live. Before-text is kept for rollback.
- **Town pages are gated:** a town gets its own page only with real local proof in the CRM (3 completed jobs, or 1 job plus 4 Job cam photos), at most 2 new town pages per 30 days, plus a similarity check against existing pages.
- **Lead tracking:** each lead has a "Found us online through" field (Google search, Google Maps, ads…). The Integrations website form fills it automatically on plans that run custom code.
- **AI (optional):** add `AI_KEY` under the connector's Script properties (optional `AI_MODEL`, `AI_EFFORT`). The same buttons then write drafts with Claude instead of templates. Autopilot can prepare drafts after each weekly audit but never publishes. The key never leaves Google's servers.
- **Where data lives:** SEO settings, approvals, and history are in the browser and in `data/seo.json` in the private data repository. Audit results stay in the connector sheet.
- **Updating the connector:** when `js/seo-connector.js` changes, paste the new code into Apps Script and use Deploy → Manage deployments → Edit → New version (the web address stays the same). The audit rules live in `js/seo-audit.js`, so most improvements need no connector update.

## Sending estimates & invoices, customer approval, Square payments

Setup steps are on **Integrations → Square & online estimates**. One free Google Apps Script web app ("Mammoth Connector", code in `js/pay-connector.js`) does all of this.

- **Preview & send** (estimates and invoices): the preview looks exactly like the PDF.
  - **Email** is sent through your Gmail (connector v3 uses `GmailApp`, so it's in Gmail's Sent folder) with the PDF attached and a button to the customer's page. The CRM records "Emailed to … sent".
  - **Text** opens your messages app with the link, then asks you to confirm it went out.
  - Without the connector, email opens Gmail with the message filled in (`js/mail.js`; the Gmail app on iPhone, Gmail in the browser elsewhere). On a computer the PDF downloads to attach; on a phone the share menu attaches it. Print / save PDF still works.
  - PDFs are made with `scrollX/scrollY: 0` and a fixed 820 px window: a page scrolled down used to produce a blank PDF.
- **All other email** (deposit requests, payment reminders, templates, partner outreach, review requests, the email link on a client card) uses the same Gmail window (`MT.mail.compose`). No button opens Outlook or the default mail app.
- **Estimate → invoice → receipt:** an accepted estimate has **Turn into an invoice** (opens the invoice filled from the estimate). A paid invoice has **Send receipt** (`MT.docs.builders.receipt`: every payment and the balance, PDF only, no customer page; `inv.receiptSends`). Recording a full payment offers it, and **Invoices → Send a receipt** lists paid invoices from the last 45 days without one.
- **Property history** (`js/history.js`): from the client card, every won job by year with work done, paid and owed, photos, permits, and open quotes, filterable by property (job address). **Email to homeowner** sends a PDF record (paid amounts only, no quotes or internal notes).
- **Permits → invoice:** each deal has a Permit section (status, village, number, dates; `deal.permit`). Saving it as **Approved** drafts the invoice from the estimate (`MT.views.invoices.autoDraft`, `inv.auto`), with deposits credited. Drafts wait under **Invoices → Ready to send** and are re-dated the day you preview and send them. Settings → Defaults has the switches (permit approved: on; estimate approved: off).
- **Customer page:** a private link (same link for updated versions). The customer can view the document, approve an estimate by typing their name, ask for changes, send a question about an invoice, or pay through Square. Opens and replies are logged in a Google Sheet the script creates.
  - Every 2 minutes, the CRM shows opens (count and last time) and approvals (estimate accepted, job Won), and flags change requests with the customer's note.
  - You get an email when the customer approves or writes. Your own look via "See customer page" isn't counted as an open.
- **Square connector:** Your Square production access token is stored only in that script's Script properties (`SQUARE_TOKEN`; optional, needed only for pay links). It's never in the browser, backups, or GitHub. Optional properties: `SQUARE_ENV=sandbox` (test mode) and `SQUARE_VERSION`.
- **Pay links:** **Request the deposit**, each invoice, and payment reminders create a Square payment link for the exact amount. Links are reused rather than duplicated, and saved on the job (`deal.payLinks`).
- **Automatic recording:** while the CRM is open, it checks unpaid links every 2 minutes. Each payment is recorded as a Square payment on the job and its invoice. A paid deposit also accepts the estimate and moves the job to Won.
- **Other Square payments** (card reader, tap to pay): **Bring in other Square payments** opens the same matching screen as the CSV import. Already recorded payments are skipped, so nothing is counted twice.
- **Square → Bookkeeping** (connector v4 `books` action): **Bookkeeping → Square → Connect Square to Bookkeeping**, starting Jan 1 of this year or an earlier year.
  - What comes in: sales (gross with tips) as Job income, card fees as Bank & card fees, refunds against income, and payouts to the bank as Transfer. All of it lands in the account "Square" (`ba_square`), keyed by `fitid` (`pay:`, `fee:`, `ref:`, `out:`).
  - Each sync re-reads the last 10 days, so late card fees arrive, and it runs on its own every 3 hours while Bookkeeping is open.
  - Once Square is synced, bank lines from Square count as transfers, and devices merge Square entries by `fitid`.
  - Square's API has no expense or Square Checking transactions, so expenses still come from bank-file imports.
- **Updating the connector:** when `js/pay-connector.js` changes, paste the new code, run `authorize` again, and use Deploy → Manage deployments → Edit → New version. The CRM rechecks the connector daily; Integrations shows which Gmail it sends from and flags an older version.

## First steps for real use

1. **Settings → Remove sample data.** Only the made-up sample records go. Anything you entered yourself (clients, leads, estimates, invoices, photos, time, bank imports) is kept, as are settings, branding, price book, overhead, templates, goal, and SEO setup. A restore point is saved first, and **Settings → Undo** puts everything back.
2. **Settings → Crew & roles:** add your crew and wages.
3. **Branding:** add your logo, colors, and yard address.
4. **Integrations:** connect GitHub on each device, and set up the website form.

## Data and privacy

- Each device keeps a copy of the data in its browser. GitHub sync keeps the copies the same.
- Keys and tokens (GitHub, Google) stay in the browser where they're entered. They're never in backups or synced files.
- The app PIN and the bookkeeping PIN are privacy screens. They don't encrypt data.
- **Settings → Download backup** saves everything except photos to a file. Photos are backed up to GitHub instead.
- App updates never erase data: new features are added around what's already saved. Removing sample data, reloading the demo, or restoring a backup file all save a restore point first (Settings → Undo). GitHub sync also keeps every past version of the data file.

## How the numbers work

- **Break-even rate per crew-hour** = (monthly overhead + monthly crew labor) ÷ billable crew-hours per month. **Recommended rate** = break-even ÷ (1 − target profit %), rounded up to $5.
- **Estimate job cost** = crew hours × break-even rate + equipment operating cost + disposal + add-on costs.
- **Revenue paid** = payments recorded, on their payment date. **Outstanding** = unpaid balance on jobs won in the period.
- **Close rate** = deals won ÷ (won + lost) in the period.
- **Profit** = job value − job cost. Job cost comes from the estimate, from your entry, or from tracked time.
- **Tracked job cost** = hours × wage × (1 + labor burden) + crew-hours × overhead per crew-hour + job expenses + estimated equipment cost.
- **Route distances** come from OpenStreetMap road data when online, otherwise straight-line × 1.25. Fuel = miles ÷ MPG × price.
- **Bookkeeping** is cash basis. Owner draws and transfers are kept out of profit.

## Files

```
index.html             App shell
css/styles.css         All styling (light/dark, print)
js/util.js             Helpers, modals, toasts
js/store.js            Data, calculations, GitHub sync
js/seed.js             Demo data
js/charts.js           Charts and growth rings
js/media.js            Job cam storage and GitHub photo backup
js/print.js            Printable estimates and invoices
js/files.js            Files and contracts attached to jobs
js/pay.js              Square pay links and automatic payment recording
js/docs.js             Preview, PDF, email/text sending, and customer activity for estimates and invoices
js/reviews.js          Google review requests after paid jobs (email via the connector, or text)
js/pay-connector.js    The Google Apps Script Square connector (copied in from Integrations)
js/brand.js            Branding
js/lock.js             PIN lock
js/crewlink.js         Crew day links and texted hours
js/seo.js              SEO settings, connector client, approvals, publishing adapters, sync
js/seo-audit.js        SEO audit rules, rankings, opportunities
js/seo-ai.js           SEO content templates and the AI hook
js/seo-connector.js    The Google Apps Script connector (copied in from the Setup tab)
js/training-lessons.js Training lessons: walkthrough steps, practice tasks, quizzes
js/views/*.js          One file per tab
js/app.js              Navigation and startup
manifest.webmanifest, sw.js, icons/   Installable phone app and offline support
```
