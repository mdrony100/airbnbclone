# StayNest — static template (public site + guest dashboard)

A fully clickable frontend template for a US vacation-rental marketplace, built with
**HTML, Tailwind CSS and vanilla JavaScript**. No framework, no bundler and no backend:
every page runs from static files and keeps its state in `localStorage`.

It covers the public journey (search → property → checkout → confirmation) and the guest
account area (overview, trips, saved stays, messages, profile and support), all sharing one
design system, one mock dataset and one storage layer.

This folder sits beside the Vue 3 application in `resources/js/` and shares its brand, palette
and listing names. Use it as the design and interaction reference, or as the front end for
the Laravel API in Phase 3.

---

## Preview

The compiled stylesheet is committed, so there is no build step to look at it.

```bash
cd template
python3 -m http.server 4173     # http://localhost:4173
```

Any static server works (`npx serve`, `php -S localhost:4173`, Laravel's `public/`).
Open `index.html` through a server rather than `file://`, because the pages are ES modules.

### Rebuilding after a change

```bash
cd template
npm install
npm run build        # regenerates the HTML pages, then compiles the CSS
npm run css:watch    # CSS only, while editing
```

`npm run build` runs `build/build.mjs` (assembles pages from `src/`) and then the Tailwind
CLI. **Order matters**: Tailwind scans the generated `*.html` files for classes, so new
utility classes must exist in the HTML before the CSS is compiled.

---

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Home: hero, search, featured stays, 14 destinations, host CTA |
| `search.html` | Results with date summary, sorting, filters, map toggle, empty state |
| `property.html?id=<listing-id>` | Gallery, amenities, sleeping, calendar, rules, location, reviews, reserve panel |
| `checkout.html?id=…&checkin=…&checkout=…&guests=…` | Editable trip, guest details, itemised total, demo booking |
| `confirmation.html[?ref=SN-XXXXXX]` | Booking reference and summary, or a reference lookup |
| `signin.html` · `signup.html` · `forgot-password.html` | Demo-only auth screens |
| `host.html[?host=<host-id>]` | Public host profile, their stays and reviews |
| `help.html` | FAQ by topic, with contact card |
| `terms.html` · `privacy.html` | Placeholder legal pages, clearly labelled |
| `404.html` | Designed not-found page |

`search.html` keeps its entire state in the query string, so a filtered view can be
shared, reloaded and navigated with the back button.

### Account pages (guest dashboard)

Every page below is guarded: signed-out visitors are redirected to
`signin.html?next=<page>` and returned afterwards.

| File | Purpose |
| --- | --- |
| `dashboard.html` | Overview: counters, next trip, recent messages, saved stays, shortcuts, sample-data controls |
| `trips.html?view=upcoming\|past\|cancelled` | My trips, split by status, with per-view empty states |
| `trip.html?ref=SN-XXXXXX` | One trip: dates, guests, itemised price, reference, host card, policy, receipt, cancellation |
| `saved.html` | Saved stays with links back to the listings and one-tap removal |
| `messages.html[?c=<listing-id>]` | Conversation list and thread, unread states, demo composer |
| `settings.html` | Display name, email, phone, contact and notification preferences, sign out, demo data |
| `support.html` | Guest FAQs and a demo support request form with confirmation |

---

## Guest dashboard behaviour

- **One shell.** `src/partials/layout-dashboard.html` adds a sticky sidebar (desktop), a
  bottom tab bar (mobile) and a slim footer; `assets/js/dashboard.js` owns the session guard,
  nav state, counters, the trip card, the receipt download and the sample-data controls.
- **Live status.** Bookings made on the public checkout appear in My trips immediately.
  Cancelling from `trip.html` sets `status: "cancelled"`, records the demo refund, and moves
  the trip to the Cancelled view on the next render. The reference never changes.
- **Messages.** One thread per listing (`staynest:messages:v1`). Opening "Message host" from a
  trip creates the thread with the mock host's welcome notes; a reply is simulated ~1s after
  you send, so the composer feels alive. Everything persists across reloads.
- **Saved stays.** The same `staynest:saved:v1` list as the public site, so a heart tapped on a
  search result is reflected in the dashboard and in the header drawer, and vice versa.
- **Sample data.** `Load sample data` (Overview, Settings, or any empty state) adds four trips
  across upcoming / past / cancelled plus two conversations with unread replies.
  `Clear demo data` removes bookings, conversations, saved stays and support requests while
  keeping you signed in, so the empty states stay reachable.

## Structure

```
template/
  *.html                  generated pages (plain static HTML - this is what ships)
  assets/
    css/site.css          compiled Tailwind (committed)
    js/
      data.js             ALL mock data + query helpers  <- the shared data file
      store.js            localStorage, pricing, availability, validation
      utils.js            money/date formatting, icons, DOM helpers
      components.js       shared markup: listing card, saved row, destination tile
      ui.js               header, saved drawer, toasts, dialogs, scroll reveal
      searchbar.js        shared search bar behaviour
      map.js + usmap.js   mock map (US state paths + price markers)
      home.js search.js property.js checkout.js confirmation.js
      auth.js host.js
    img/                  56 property photos + 1 hero (WebP, 1400x1050)
    favicon.svg
  src/
    styles.css            Tailwind source + component layer
    partials/             layout, header, footer, search bar
    pages/                page bodies with a <!--meta …--> header
  build/build.mjs         page assembler
  tailwind.config.js      brand tokens (name, colours, type, radii, shadows)
```

**Editing the HTML.** The `*.html` files at the root are generated from `src/pages/*.html`
plus `src/partials/*.html`. Change the source and re-run `npm run build:pages`, or edit the
generated HTML directly if you are handing the static files to a backend and no longer want
the generator. The generated files have no build-time placeholders: what you see is what a
server would return.

**Brand.** Name, colours, type, radii and shadows live in `tailwind.config.js`; the wordmark
and icon are inline SVG in `src/partials/header.html` and `src/partials/footer.html`. The
accent (`#C4472F`) is chosen so white button text and coral links both clear WCAG AA on the
paper background.

---

## Data contract for Phase 2

### Listings

Fourteen listings live in `assets/js/data.js`. `id` is a stable slug, is used in URLs
(`property.html?id=…`) and is the photo prefix (`assets/img/<id>-1.webp` … `-4.webp`).

| id | Stay | Where | Type | Nightly |
| --- | --- | --- | --- | --- |
| `cypress-point-cabin` | Cypress Point Cabin | Big Sur, CA | cabin | $420 |
| `sands-end-beach-house` | Sand's End Beach House | Cannon Beach, OR | beach house | $365 |
| `tahoe-ridge-cabin` | Tahoe Ridge Cabin | South Lake Tahoe, CA | cabin | $290 |
| `joshua-tree-desert-villa` | Joshua Tree Desert Villa | Joshua Tree, CA | villa | $480 |
| `red-rock-villa` | Red Rock Villa | Sedona, AZ | villa | $395 |
| `aspen-hollow-lodge` | Aspen Hollow Lodge | Aspen, CO | house | $780 |
| `ocean-drive-apartment` | Ocean Drive Apartment | Miami Beach, FL | apartment | $340 |
| `conch-cottage` | Conch Cottage | Key West, FL | beach house | $410 |
| `forsyth-flat` | Forsyth Flat | Savannah, GA | apartment | $235 |
| `harborside-house` | Harborside House | Bar Harbor, ME | house | $320 |
| `hudson-valley-farmhouse` | Hudson Valley Farmhouse | Rhinebeck, NY | house | $275 |
| `blue-ridge-frame` | Blue Ridge Frame | Asheville, NC | cabin | $260 |
| `sleeping-bear-cabin` | Sleeping Bear Dunes Cabin | Empire, MI | cabin | $245 |
| `taos-adobe-villa` | Adobe Courtyard Villa | Taos, NM | villa | $340 |

Host ids: `marisol`, `jonah`, `priya`, `dell`, `tessa`, `marcus`, `aiko`, `ben`.

Each listing carries `price`, `cleaningFee`, `guests`, `bedrooms`, `beds`, `baths`,
`amenities[]`, `sleeping[]`, `rules[]`, `minNights`, `checkIn`, `checkOut`, `lat`/`lng` and
`blocked` (reserved date ranges, expressed as day offsets from today so the demo always has
upcoming availability gaps).

### Pricing

`store.js → quoteFor(listing, checkIn, checkOut)` is the only place money is calculated:

```
subtotal   = nightlyRate × nights
cleaning   = listing.cleaningFee        (0 nights: 0)
serviceFee = round(subtotal × 0.11)     (PRICING.serviceFeeRate)
taxes      = round((subtotal + cleaning) × 0.085)   (PRICING.taxRate)
total      = subtotal + cleaning + serviceFee + taxes
```

The listing page, checkout and confirmation all call it, so they cannot disagree.

### Booking object (`staynest:bookings:v1`)

```json
{
  "reference": "SN-TQ83YY",
  "listingId": "blue-ridge-frame",
  "listingTitle": "Blue Ridge Frame",
  "checkIn": "2026-12-02",
  "checkOut": "2026-12-05",
  "nights": 3,
  "guests": 2,
  "guestName": "Alex Rivera",
  "guestEmail": "alex@example.com",
  "guestNotes": "",
  "currency": "USD",
  "nightlyRate": 260,
  "subtotal": 780,
  "cleaningFee": 125,
  "serviceFee": 86,
  "taxes": 77,
  "total": 1068,
  "status": "confirmed",
  "payment": "demo",
  "createdAt": "2026-11-22T08:31:00.000Z"
}
```

`reference` is the guest-facing key (`SN-` plus six characters, no `0/O/1/I`) and is the
lookup used by `confirmation.html?ref=` and `trip.html?ref=`. `payment` is always `demo`.

**Status fields added by the dashboard milestone** (absent on Phase 1 records, which are
treated as `confirmed`):

| Field | Values | Meaning |
| --- | --- | --- |
| `status` | `confirmed` · `cancelled` | Trip state. Upcoming vs past is derived from `checkOut`, never stored. |
| `cancelledAt` | ISO timestamp | Set by `store.cancelBooking`. |
| `refundAmount` | number | What the demo policy would have returned. |
| `refundTier` | `free` · `half` · `none` | Which cancellation window applied. |
| `source` | `sample` | Present only on seeded review data, so it can be identified and cleared. |

Cancellation windows live in `store.cancellationTerms()`: free for 5 days after booking,
50% up to 7 days before check-in, then non-refundable. `PRICING.freeCancellationDays` is the
single knob.

### Conversation object (`staynest:messages:v1`)

```json
{
  "id": "blue-ridge-frame",
  "listingId": "blue-ridge-frame",
  "listingTitle": "Blue Ridge Frame",
  "hostId": "mara",
  "hostName": "Mara Whitfield",
  "hostInitials": "MW",
  "createdAt": "2026-11-22T08:32:00.000Z",
  "updatedAt": "2026-11-22T08:34:00.000Z",
  "messages": [
    { "id": "m-8f2k1", "from": "host", "text": "Hi Alex, I'm Mara…", "at": "…", "read": false }
  ]
}
```

The thread id **is** the listing id, so `messages.html?c=<listing-id>` is the deep link used
by trip pages and the confirmation screen. `from` is `guest` or `host`; unread means
`from === "host" && !read`.

### Profile and support

- `staynest:profile:v1` — `{ displayName, email, phone, contact: { email, sms, whatsapp },
  notifications: { trips, messages, priceDrops, newsletter }, currency, updatedAt }`. Saving
  the display name or email also updates `staynest:session:v1` so the header follows.
- `staynest:support:v1` — `[{ reference: "SUP-XXXXXX", topic, subject, message, email,
  status: "received", createdAt }]`, newest first.

### localStorage keys

| Key | Shape | Written by |
| --- | --- | --- |
| `staynest:saved:v1` | `string[]` listing ids, newest first | `store.toggleSaved` |
| `staynest:bookings:v1` | `Booking[]`, newest first | `store.saveBooking` |
| `staynest:session:v1` | `{ name, email, initials, signedInAt, demo }` | `store.signIn` |
| `staynest:search:v1` | `{ destination, checkin, checkout, guests }` | `searchbar.js` |
| `staynest:profile:v1` | `{ displayName, email, phone, contact, notifications, currency }` | `store.saveProfile` |
| `staynest:messages:v1` | `Thread[]`, newest activity first | `store.sendMessage`, `ensureConversation` |
| `staynest:support:v1` | `Request[]`, newest first | `store.addSupportRequest` |
| `staynest:seeded:v1` | `true` once sample data has been loaded | `store.loadSampleData` |

No other keys are written. Nothing is sent to a server, no card data is collected, and no
password is stored (the auth screens validate length and then discard the value).

### Wiring a real backend

Two seams:

1. **`assets/js/data.js`** — replace `LISTINGS`, `DESTINATIONS` and the `*For()` helpers with
   fetches. Every page imports through these functions.
2. **`assets/js/store.js`** — replace the `localStorage` reads/writes with API calls, keeping
   the same function names and shapes (`getSavedIds`, `toggleSaved`, `getBookings`,
   `saveBooking`, `getBookingByReference`, `quoteFor`, `validateStay`).

The pages themselves contain no data logic, so a Laravel API can be dropped in behind those
two files. The expected endpoints are listed in `../docs/api-contract.md`.

---

## What is demo-only

- **Photography** is AI-generated for this template (WebP, 1400×1050). Swap the files in
  `assets/img/` keeping the `<id>-<1..4>.webp` naming, or change `photosFor()` in `data.js`.
- **The map** is a simplified US outline (`usmap.js`) with markers placed from each listing's
  coordinates. No tiles, no provider key. Clicking a marker scrolls to and highlights its card;
  hovering a card highlights its marker.
- **Auth** creates a local session only. There is no server, no email and no password store.
- **Checkout** takes no payment and has no card fields. It writes a booking to
  `localStorage` and redirects to the confirmation page.
- **My trips and account** are real, working screens over the same local records. Hosts are
  fictional: replies are generated locally, and the support form saves your message without
  sending anything. Changing a confirmed booking's dates is not supported yet (cancel and
  rebook instead) because it needs a live availability re-quote.
- **`404.html`** is the designed page. On a static host, map unknown paths to it (Netlify
  `/* /404.html 404`, nginx `error_page 404 /404.html`, Apache `ErrorDocument 404 /404.html`).

## Accessibility and motion

Semantic landmarks, one `h1` per page, a skip link, visible `:focus-visible` rings, native
`<dialog>` for every overlay (focus is trapped and returned, Esc closes), labelled form
controls, `aria-pressed` on save buttons, `aria-live` on the result count, and keyboard
operable map markers. `prefers-reduced-motion` removes transitions, scroll animation and the
card highlight.

## Tested flows

Verified in Chromium at 390 / 834 / 1440 px with no console errors and no horizontal
overflow:

1. Home → search by destination, dates and guests → results with date summary.
2. Filters (price, type, bedrooms, amenities), sorting, active-filter chips, empty state,
   map toggle, marker → card selection.
3. Results → property → gallery lightbox (click, arrow keys, Esc), calendar date selection,
   guest count change, quote update.
4. Save / unsave → `staynest:saved:v1` → header count and saved drawer, still correct after a
   reload.
5. Reserve → checkout → edit dates/guests (totals follow) → validation → confirm → booking
   reference, and the booking still present after a reload and via reference lookup.
6. Demo sign-in, sign-up and password reset; mobile filter sheet and mobile reserve sheet.

### End-to-end demo sequence (public site → dashboard)

Run this in one browser profile to see every integration point:

1. `index.html` → search a destination and dates → `search.html` → open a stay.
2. Tap the heart on a result or on the property page (this is the saved stay).
3. `property.html` → pick dates and guests → **Reserve** → `checkout.html` → confirm the demo
   booking → note the `SN-` reference.
4. **Go to My trips** on the confirmation page → the booking is listed as Upcoming.
5. Open the trip → **Message host** → send a message (a reply arrives after a moment).
6. Back on the trip → **Download receipt** → open the saved HTML file.
7. **Cancel booking** → confirm → the trip now shows Cancelled and sits in the Cancelled tab.
8. Reload: saved stays, the message thread and the cancelled status are all still there.
9. `dashboard.html` → **Load sample data** to populate upcoming, past and cancelled views.
10. `settings.html` → change the display name → the header greeting follows → **Sign out** →
    any account URL now redirects to `signin.html` with a signed-out note.

Verified in Chromium at 390 / 768 / 1024 / 1440 px: no console errors, no horizontal
overflow on any page, tab bar and sidebar swap correctly, dialogs trap focus and return it,
Esc closes, tap targets are 54 px tall on mobile, and `prefers-reduced-motion` removes the
reveal and card transitions.
7. Link and anchor audit: 480 internal links resolve, no broken in-page anchors.
