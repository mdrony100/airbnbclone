# StayNest

A USA vacation rental marketplace, built as an Airbnb-inspired MVP with original branding.
One Laravel application serves the REST API and the Vue 3 single-page app.

## Status

| Milestone | Scope | State |
| --- | --- | --- |
| 1 | Public website and booking frontend | Complete |
| 2 | Customer dashboard (guest + host) | Complete |
| 3 | Laravel 12 REST API + database, wired to the Vue app | Complete |

## Stack

| Layer | Technology |
| --- | --- |
| Backend | Laravel 12, PHP 8.2+, Sanctum tokens, MySQL 8 (SQLite works locally) |
| Frontend | Vue 3 + TypeScript + Vite + Pinia + Vue Router + Tailwind CSS |
| Build | `laravel-vite-plugin` (one manifest, `@vite()` in Blade) |

## Repository layout

```
app/                     Laravel application code (controllers, models, support)
bootstrap/  config/      Laravel framework wiring and configuration
database/                Migrations, seeders, seed data (database/seed-data/staynest.json)
docs/                    API contract and dashboard notes
public/                  Web root (index.php, favicon, built assets in public/build)
resources/css/app.css    Tailwind entry (theme tokens in tailwind.config.js)
resources/js/            Vue SPA: app.ts, App.vue, pages/, components/, router/,
                         stores/, services/, composables/, types/, utils/, data/
resources/views/app.blade.php   Single Blade shell that mounts the SPA
routes/api.php           REST API consumed by the Vue app
routes/web.php           Serves the SPA shell for every non-API URL
template/                Dependency-free HTML + Tailwind + vanilla JS reference build
tests/                   PHPUnit feature and unit tests
```

Vue Router owns client-side navigation. `routes/web.php` renders `resources/views/app.blade.php`
for `/` and for any unmatched URL, so deep links such as `/search` or `/dashboard/trips`
work on a hard refresh. API routes stay under `/api`.

## Quick start

```bash
composer install
cp .env.example .env
php artisan key:generate

# Local database (SQLite, no server needed)
sed -i 's/^DB_CONNECTION=mysql/DB_CONNECTION=sqlite/' .env
touch database/database.sqlite
php artisan migrate --seed

npm install
npm run dev          # Vite dev server on :5173, proxies /api to :8000
```

In a second terminal:

```bash
php artisan serve    # http://localhost:8000
```

Open http://localhost:8000 for the built app, or http://localhost:5173 for hot reload.

### Production build

```bash
npm run build        # type-checks with vue-tsc, writes public/build
php artisan serve    # Laravel serves the compiled assets
```

Requires PHP 8.2+, Composer 2, Node 20+ and npm 10+.

For MySQL, set `DB_CONNECTION=mysql` with the usual `DB_*` values in `.env`; the migrations
and seeders are database-agnostic.

## API

The full contract is in [docs/api-contract.md](docs/api-contract.md). Health check:

```bash
curl http://localhost:8000/api/health
```

Every call from the Vue app goes through `resources/js/services/api.ts`, which reads
`VITE_API_BASE_URL` (default `/api`, so it is same-origin in production and proxied in dev).
Sanctum bearer tokens are kept in local storage under `staynest.token.v1`.

## Static template

`template/` shares the StayNest brand, palette, listing names and booking data shape, but
runs with no build step and no framework. It is the quickest way to review the public
journey and the guest account area without running Laravel.

```bash
cd template && python3 -m http.server 4173   # http://localhost:4173
```

See [template/README.md](template/README.md) for the page list, dashboard behaviour, data
contract and demo sequence.

## What works

- Search with destination, dates and guests, stored in URL query parameters so results are
  shareable and the back button behaves.
- Filters for price, property type, bedrooms, bathrooms, guests and amenities, plus sorting
  by recommended, price or rating, and a list/map toggle.
- Property pages with photo collage, full-screen gallery, availability calendar with
  blocked dates, host profile, amenities, house rules, reviews and related stays.
- Booking flow against real API endpoints: date and guest validation, price breakdown,
  guest details, policy acceptance, demo payment, then processing, success and failure
  screens.
- Guest and host dashboards: trips, reservation detail, messages, wishlists, reviews,
  account settings, plus host listings, listing editor, calendar, reservations, earnings
  and reviews.
- Registration, login, demo login, email verification and password reset through Sanctum.
- Wishlist that survives a reload, kept in local storage.
- Responsive layouts verified at 390px, 834px and 1440px, with keyboard navigation,
  focus-visible states and reduced-motion support.

## Demo content

All 20 properties, hosts, reviews and testimonials are fictional and labelled as demo
content in the interface. Photography is placeholder imagery (see
`resources/js/data/photos.ts`). Nothing here is a real listing and no real payment can be
taken; the checkout is explicitly a simulation.

## Known limitations

- Listing photos are licensed placeholders with a stable set per property, not matched to
  the property type. Swapping in real photography means editing one file.
- The map is a labelled placeholder with approximate pins. A real provider (Mapbox or
  Google) needs an API key before it can render tiles.
- Payments are simulated. Wiring a real gateway means replacing `BookingController::pay`
  and the checkout screen.

## Demo accounts

`php artisan migrate --seed` creates these logins (see `app/Support/DemoAccounts.php`):

| Role | Email | Password | Lands on |
| --- | --- | --- | --- |
| Admin | admin@staynest.demo | admin1234 | /admin (admin-only layout) |
| Host | host@staynest.demo | host1234 | /dashboard/hosting |
| Customer | guest@staynest.demo | guest1234 | /dashboard |

Re-seed just the logins at any time with `php artisan db:seed --class=DemoAccountsSeeder`.
