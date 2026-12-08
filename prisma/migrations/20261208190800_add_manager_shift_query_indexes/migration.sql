CREATE INDEX "shifts_clockInTime_idx"
ON "public"."shifts" ("clockInTime");

CREATE INDEX "shifts_createdAt_id_idx"
ON "public"."shifts" ("createdAt", "id");

CREATE INDEX "shifts_userId_createdAt_id_idx"
ON "public"."shifts" ("userId", "createdAt", "id");
