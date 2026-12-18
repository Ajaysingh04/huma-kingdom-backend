# Single-vendor catalog setup

The customer API and order API use `SINGLE_VENDOR_RESTAURANT_ID` as the one active restaurant. The partner account must own that restaurant. The value must be the restaurant document's MongoDB `_id`, not the vendor user's ID.

## Local development

1. In `backend/.env`, set `MONGO_URI` to the database you intend to use and set `SINGLE_VENDOR_RESTAURANT_ID` to the Huma Kingdom restaurant ID. Never commit this file.
2. From `backend/`, run `npm run migrate:single-vendor:dry-run` and inspect the restaurant name and item counts.
3. Run `npm run migrate:single-vendor:apply` only when the dry run names the correct vendor. This reassigns Food documents, preserves order documents, and updates the vendor's cuisine list.
4. Start the API with `npm run dev`. The local API is `http://localhost:5000/api`.

## Production

The installed mobile apps point to `https://huma-kingdom.onrender.com/api`; a local backend is not used by those builds. In the hosting service that serves that URL, configure `MONGO_URI` to the production database and `SINGLE_VENDOR_RESTAURANT_ID` to the existing Huma Kingdom outlet ID, then deploy this backend code. Do not point production at a local MongoDB.

After deploy, run the migration from that hosting provider's one-off shell/job using the same production environment: `npm run migrate:single-vendor:dry-run`, review its output, then `npm run migrate:single-vendor:apply`. The migration is repeatable. It changes only `Food.restaurant` and the target restaurant's `cuisineTypes`; it does not delete foods or rewrite historical orders.

Until the production code and migration are both applied, the live app will continue using the old catalog and routing behavior. Verify `/api/restaurants`, `/api/foods`, and then a controlled COD order through customer, vendor, and delivery apps after deployment. Keep the order open until the vendor and rider OTP handoff steps are checked.
