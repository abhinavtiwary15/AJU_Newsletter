BEGIN;

-- Block role writes while the counter is initialized and the trigger is installed.
LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE "AdminRoleGuard" (
    "id" INTEGER PRIMARY KEY CHECK ("id" = 1),
    "adminCount" INTEGER NOT NULL CHECK ("adminCount" >= 0)
);

INSERT INTO "AdminRoleGuard" ("id", "adminCount")
SELECT 1, COUNT(*) FROM "User" WHERE "role" = 'ADMIN';

CREATE FUNCTION maintain_admin_count() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    was_admin BOOLEAN := false;
    is_admin BOOLEAN := false;
BEGIN
    IF TG_OP <> 'INSERT' THEN
        was_admin := OLD."role" = 'ADMIN';
    END IF;
    IF TG_OP <> 'DELETE' THEN
        is_admin := NEW."role" = 'ADMIN';
    END IF;

    -- Updating the same row serializes concurrent transitions into and out of ADMIN.
    IF is_admin AND NOT was_admin THEN
        UPDATE "AdminRoleGuard" SET "adminCount" = "adminCount" + 1 WHERE "id" = 1;
    ELSIF was_admin AND NOT is_admin THEN
        UPDATE "AdminRoleGuard" SET "adminCount" = "adminCount" - 1
        WHERE "id" = 1 AND "adminCount" > 1;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Cannot remove the last remaining ADMIN.'
                USING ERRCODE = '23514', CONSTRAINT = 'keep_last_admin';
        END IF;
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER maintain_admin_count
AFTER INSERT OR UPDATE OF "role" OR DELETE ON "User"
FOR EACH ROW EXECUTE FUNCTION maintain_admin_count();

COMMIT;
