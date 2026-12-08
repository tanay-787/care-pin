DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "public"."shifts"
    WHERE "clockOutTime" IS NOT NULL
      AND "clockOutTime" < "clockInTime"
  ) THEN
    RAISE EXCEPTION 'Cannot add derived shift durations: completed shifts contain a clock-out time before clock-in. Reconcile these rows first.';
  END IF;
END $$;

ALTER TABLE "public"."shifts"
ADD COLUMN "clockInNotes" TEXT,
ADD COLUMN "clockOutNotes" TEXT;
