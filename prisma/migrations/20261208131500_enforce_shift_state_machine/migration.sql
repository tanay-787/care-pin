DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "public"."shifts"
    WHERE ("status" = 'CLOCKED_IN' AND "clockOutTime" IS NOT NULL)
       OR ("status" = 'CLOCKED_OUT' AND "clockOutTime" IS NULL)
  ) THEN
    RAISE EXCEPTION 'Cannot migrate shifts: status and clockOutTime disagree. Reconcile these rows before applying this migration.';
  END IF;

  IF EXISTS (
    SELECT "userId"
    FROM "public"."shifts"
    WHERE "clockOutTime" IS NULL
    GROUP BY "userId"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot migrate shifts: a worker has multiple open shifts. Reconcile these rows before applying this migration.';
  END IF;
END $$;

CREATE UNIQUE INDEX "shifts_one_open_per_user"
ON "public"."shifts" ("userId")
WHERE "clockOutTime" IS NULL;

ALTER TABLE "public"."shifts" DROP COLUMN "status";
DROP TYPE "public"."ShiftStatus";
