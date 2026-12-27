import assert from "node:assert/strict";
import { once } from "node:events";
import { scryptSync } from "node:crypto";
import { test } from "node:test";
import { createApp } from "../src/app";

test("signup hashes passwords and neither endpoint returns credentials", async (t) => {
  const records = [{ id: "old", username: "legacy", password: "old-plaintext" }];
  const project = ({ id, username }: (typeof records)[number]) => ({ id, username });
  const app = createApp({
    async findMany({ select }) {
      assert.deepEqual(select, { id: true, username: true });
      return records.map(project);
    },
    async create({ data, select }) {
      assert.deepEqual(select, { id: true, username: true });
      if (records.some((record) => record.username === data.username)) {
        throw { code: "P2002" };
      }
      const record = { id: String(records.length), ...data };
      records.push(record);
      return project(record);
    },
  });

  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  const signup = (username: unknown, password: unknown) => fetch(`${base}/signup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  const password = "synthetic-test-password";
  for (const username of ["alice", "bob"]) {
    const response = await signup(username, password);
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), {
      message: "User created successfully",
      user: { id: String(records.length - 1), username },
    });
    const stored = records.at(-1)!;
    assert.notEqual(stored.password, password);
    const [algorithm, n, r, p, salt, key] = stored.password.split("$");
    assert.equal(algorithm, "scrypt");
    assert.ok(salt && key);
    assert.equal(Buffer.from(salt, "hex").length, 16);
    assert.equal(
      scryptSync(password, Buffer.from(salt, "hex"), 64, {
        N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024,
      }).toString("hex"),
      key,
    );
  }
  assert.notEqual(records[1]!.password, records[2]!.password);

  const all = await fetch(base);
  assert.equal(all.status, 200);
  assert.deepEqual(await all.json(), { users: records.map(project) });
  assert.equal((await signup("", password)).status, 400);
  assert.equal((await signup("charlie", 42)).status, 400);
  assert.equal((await signup("charlie", "x".repeat(1025))).status, 400);
  const duplicate = await signup("alice", password);
  assert.equal(duplicate.status, 409);
  assert.equal(records.length, 3);
});
