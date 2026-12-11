import assert from "node:assert/strict";
import {once} from "node:events";
import test from "node:test";
import {ObjectId} from "mongodb";
import type {UserDocument} from "./types.js";

test("changing credentials requires reauthentication and revokes the old session", async (context) => {
  process.env.NODE_ENV = "test";
  process.env.DATABASE_ENGINE = "mongodb";
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
  process.env.JWT_SECRET = "isolated-test-key-for-profile-security";
  const {app} = await import("./server.js");
  const {db} = await import("./database.js");
  const {createToken, passwords} = await import("./security.js");

  let user: UserDocument = {
    _id: new ObjectId(),
    name: "Test reporter",
    email: "reporter@example.com",
    password_hash: await passwords.hash("current-test-password"),
    provider: "email",
    role: "reporter",
    active: true,
    created_at: new Date(),
  };
  context.mock.method(db, "collection", () => ({
    findOne: async (query: {_id?: ObjectId; email?: string}) =>
      query._id?.equals(user._id) || query.email === user.email ? user : null,
    findOneAndUpdate: async (_query: unknown, update: {$set: Partial<UserDocument>}) => {
      user = {...user, ...update.$set};
      return user;
    },
  }));

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/auth`;
  const originalToken = createToken(user);
  const patch = (body: Record<string, string>) => fetch(`${base}/profile`, {
    method: "PATCH",
    headers: {authorization: `Bearer ${originalToken}`, "content-type": "application/json"},
    body: JSON.stringify(body),
  });

  assert.equal((await patch({name: "Renamed reporter", email: user.email})).status, 200);
  assert.equal((await patch({email: "new@example.com"})).status, 403);
  assert.equal((await patch({password: "new-test-password", currentPassword: "wrong"})).status, 403);
  assert.equal(user.email, "reporter@example.com");
  assert.equal(user.session_version, undefined);

  const result = await patch({email: "new@example.com", currentPassword: "current-test-password"});
  assert.equal(result.status, 200);
  assert.equal(user.email, "new@example.com");
  assert.ok(user.session_version);
  assert.equal((await fetch(`${base}/me`, {headers: {authorization: `Bearer ${originalToken}`}})).status, 401);

  const cookie = result.headers.get("set-cookie")?.split(";")[0];
  assert.match(cookie ?? "", /^news_token=/);
  const current = await fetch(`${base}/me`, {headers: {cookie: cookie!}});
  assert.equal(current.status, 200);
  assert.equal((await current.json()).user.email, "new@example.com");
});
