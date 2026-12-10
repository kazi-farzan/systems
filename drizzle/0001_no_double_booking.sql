-- No double bookings, enforced by the database itself.
--
-- A plain UNIQUE (staff_id, starts_at) only catches two bookings that start at the
-- SAME moment. It misses 10:00-11:00 vs 10:30-11:30. An EXCLUSION constraint
-- compares every pair of rows with operators instead of plain equality:
--
--   staff_id WITH =                        same staff member, AND
--   tstzrange(starts_at, ends_at) WITH &&  time ranges overlap  →  reject the second one.
--
-- '[)' means "includes the start, excludes the end", so 10:00-11:00 followed by
-- 11:00-12:00 is fine. WHERE skips cancelled bookings, so their slot opens up again.
--
-- btree_gist is a standard Postgres extension that lets a GiST index (the kind that
-- understands ranges) also compare plain values like staff_id.

CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "booking"."bookings"
  ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "staff_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  )
  WHERE ("status" <> 'cancelled');
