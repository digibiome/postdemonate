-- Which accounts may open the staff controls. Nobody has the permission until `pnpm staff add`.
ALTER TABLE "User" ADD COLUMN "isStaff" BOOLEAN NOT NULL DEFAULT false;
