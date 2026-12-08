CREATE TABLE "public"."shift_corrections" (
    "id" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "previousClockOutTime" TIMESTAMP(3),
    "correctedClockOutTime" TIMESTAMP(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shift_corrections_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "shift_corrections_shiftId_key"
ON "public"."shift_corrections"("shiftId");

CREATE INDEX "shift_corrections_actorUserId_idx"
ON "public"."shift_corrections"("actorUserId");

ALTER TABLE "public"."shift_corrections"
ADD CONSTRAINT "shift_corrections_shiftId_fkey"
FOREIGN KEY ("shiftId") REFERENCES "public"."shifts"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "public"."shift_corrections"
ADD CONSTRAINT "shift_corrections_actorUserId_fkey"
FOREIGN KEY ("actorUserId") REFERENCES "public"."users"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
