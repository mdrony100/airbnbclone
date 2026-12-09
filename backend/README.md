# StayNest API (Laravel 12)

REST backend for the StayNest Vue application. Implements `docs/api-contract.md`:
catalogue search and filtering, property detail and availability, the booking and
demo payment flow, Sanctum auth, wishlist, and the guest/host dashboard.

## Stack

- Laravel 12 (PHP 8.2+)
- MySQL 8 in production, SQLite for a zero-setup local run
- Laravel Sanctum bearer tokens (no sessions, no CSRF for the SPA)
- Eloquent models with string ids preserved from the demo content

## Run it

```bash
cd backend
composer install
cp .env.example .env          # then set DB_* (MySQL) or DB_CONNECTION=sqlite
php artisan key:generate
touch database/database.sqlite   # only for the SQLite run
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

The seed data in `database/seed-data/staynest.json` is the demo content exported
from `frontend/src/data`, so the API starts with the same 20 stays, 10 destinations,
2 accounts, 5 host listings, 9 reservations and 4 message threads.

## Demo accounts

| Account | Email | Password |
| --- | --- | --- |
| Guest and host (Ada) | guest@staynest.demo | demo1234 |
| Host (Marisol) | host@staynest.demo | demo1234 |

`POST /api/auth/demo` exchanges one of those accounts for a Sanctum token; it is what
the "Enter as guest/host" buttons use, and it exists only for the prototype.

## Endpoints

All routes live in `routes/api.php`. Public: `/properties`, `/properties/{slug}`,
`/properties/{slug}/related`, `/properties/{slug}/availability`, `/destinations`,
`/bookings`, `/bookings/{code}`, `/bookings/{code}/confirm`, `/bookings/{code}/pay`,
`/auth/*`. Authenticated (`Authorization: Bearer <token>`): `/dashboard`,
`/accounts/{id}`, `/listings*`, `/reservations*`, `/reviews*`, `/conversations*`,
`/wishlist*`, `/payouts`, `/notifications*`, `/tickets`.

Rules enforced server-side:

- Totals are recomputed from the property rate, never trusted from the client.
- A blocked or already-booked night returns `409`; validation returns `422`.
- A host can submit, pause, resume or withdraw a listing but cannot publish a new
  one: `pending -> published` is rejected with `403` (admin approval is out of scope).
- Cancellation refunds use the policy snapshotted on the booking.
- Dashboard reads resolve the account from the token; an `accountId` in a body is
  never trusted.
- Conversations are visible only to their guest and host.

## Notes

- Payments are still a simulation: `confirm`/`pay` mark the booking paid and create
  the host payout row. No card data is stored.
- Identity verification and Stripe Connect onboarding stay explicitly pending, as
  the contract requires.
- The sandbox this was built in has no `pdo_mysql` extension, so the local run uses
  SQLite. Migrations use portable column types; switching `DB_CONNECTION=mysql` is
  the only change needed on a MySQL host.
