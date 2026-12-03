ALTER TABLE "WorkingHour" DROP CONSTRAINT "WorkingHour_pkey";

ALTER TABLE "WorkingHour"
ADD COLUMN "id" UUID,
ADD COLUMN "date" DATE,
ADD COLUMN "startMinute" INTEGER,
ADD COLUMN "endMinute" INTEGER;

UPDATE "WorkingHour"
SET
    "id" = gen_random_uuid(),
    "date" = CAST("startTime" AS DATE),
    "startMinute" = CAST(
        EXTRACT(HOUR FROM "startTime") * 60 +
        EXTRACT(MINUTE FROM "startTime") AS INTEGER
    ),
    "endMinute" = CAST(
        EXTRACT(HOUR FROM "endTime") * 60 +
        EXTRACT(MINUTE FROM "endTime") AS INTEGER
    );

ALTER TABLE "WorkingHour"
ALTER COLUMN "id" SET NOT NULL,
ALTER COLUMN "date" SET NOT NULL,
ALTER COLUMN "startMinute" SET NOT NULL,
ALTER COLUMN "endMinute" SET NOT NULL,
DROP COLUMN "startTime",
DROP COLUMN "endTime";

ALTER TABLE "WorkingHour"
ADD CONSTRAINT "WorkingHour_pkey" PRIMARY KEY ("id");

CREATE UNIQUE INDEX "WorkingHour_workerId_date_startMinute_key"
ON "WorkingHour"("workerId", "date", "startMinute");

CREATE INDEX "WorkingHour_workerId_date_idx"
ON "WorkingHour"("workerId", "date");
