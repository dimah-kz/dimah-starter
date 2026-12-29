-- The organization_slug_key constraint already enforces uniqueness on slug.
DROP INDEX "auth"."organization_slug_uidx";
