import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { Client } from "pg";

test("concurrent role changes cannot remove the last administrator", async () => {
  const connectionString = process.env.TEST_DATABASE_URL;
  assert.ok(connectionString, "Set TEST_DATABASE_URL to a disposable PostgreSQL database.");

  const schema = `role_test_${randomUUID().replaceAll("-", "")}`;
  const first = new Client({ connectionString });
  const second = new Client({ connectionString });
  await first.connect();

  try {
    await first.query(`CREATE SCHEMA "${schema}"`);
    await first.query(`SET search_path TO "${schema}"`);

    const migrations = new URL("../prisma/migrations/", import.meta.url);
    const directories = await readdir(migrations, { withFileTypes: true });
    for (const name of directories.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()) {
      await first.query(await readFile(new URL(`${name}/migration.sql`, migrations), "utf8"));
    }

    await first.query(
      `INSERT INTO "User" ("id", "email", "role") VALUES
       ('one', 'one@example.test', 'ADMIN'), ('two', 'two@example.test', 'ADMIN')`
    );

    await second.connect();
    await second.query(`SET search_path TO "${schema}"`);
    await second.query("SET lock_timeout TO '5s'");
    const demote = (db, userId) =>
      db.query(`UPDATE "User" SET "role" = 'STUDENT' WHERE "id" = $1`, [userId]);
    const { rows: [{ pid }] } = await second.query("SELECT pg_backend_pid() AS pid");

    await first.query("BEGIN");
    assert.equal((await demote(first, "one")).rowCount, 1);
    const concurrentDemotion = assert.rejects(demote(second, "two"), {
      constraint: "keep_last_admin",
    });
    // Observe PostgreSQL blocking the second connection before committing the first.
    let blocked = false;
    for (let attempt = 0; attempt < 50 && !blocked; attempt++) {
      const { rows } = await first.query(
        "SELECT pg_backend_pid() = ANY(pg_blocking_pids($1)) AS blocked",
        [pid]
      );
      blocked = rows[0].blocked;
      if (!blocked) await delay(20);
    }
    await first.query("COMMIT");
    await concurrentDemotion;
    assert.ok(blocked, "The second demotion must wait for the first transaction.");
    const remaining = await first.query(`SELECT "id" FROM "User" WHERE "role" = 'ADMIN'`);
    assert.equal(remaining.rowCount, 1);
    await assert.rejects(
      first.query(`DELETE FROM "User" WHERE "id" = $1`, [remaining.rows[0].id]),
      { constraint: "keep_last_admin" }
    );
  } finally {
    await first.query("ROLLBACK");
    await second.end();
    await first.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await first.end();
  }
});
