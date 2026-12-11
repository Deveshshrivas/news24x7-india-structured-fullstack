import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {once} from "node:events";
import test from "node:test";
import {ObjectId} from "mongodb";
import type {UserDocument} from "./types.js";

test("Google sign-in keeps the exchange server-side and breaking drafts require permission", async (context) => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_ENGINE: "mongodb",
    MONGODB_URI: "mongodb://127.0.0.1:27017",
    JWT_SECRET: "isolated-test-key-for-public-exposure",
    GOOGLE_CLIENT_ID: "local-test-client",
    GOOGLE_CLIENT_SECRET: "local-test-secret",
    GOOGLE_REDIRECT_URL: "http://localhost:3000/api/backend/auth/google/callback",
    FRONTEND_URL: "http://localhost:3000",
    TRUST_PROXY: "0",
  });
  const {app} = await import("./server.js");
  const {db} = await import("./database.js");
  const {createToken} = await import("./security.js");
  const user: UserDocument = {
    _id: new ObjectId(), name: "Test admin", email: "admin@example.com",
    provider: "email", role: "admin", active: true, created_at: new Date(),
  };
  const breaking = [{_id: new ObjectId(), text: "Published item", active: true},
    {_id: new ObjectId(), text: "Private draft", active: false}];
  context.mock.method(db, "collection", (name: string) => {
    if (name === "users") return {findOne: async () => user};
    assert.equal(name, "breaking_news");
    return {find: (query: {active?: boolean}) => ({
      sort: () => ({toArray: async () => breaking.filter(item => query.active === undefined || item.active === query.active)}),
    })};
  });

  const server = app.listen(0,"127.0.0.1");
  await once(server,"listening");
  context.after(()=>{server.closeAllConnections();server.close();});
  const address=server.address();
  assert.ok(address && typeof address!=="string");
  const base=`http://127.0.0.1:${address.port}`;
  const request=globalThis.fetch;
  const start=await request(`${base}/auth/google`,{redirect:"manual"});
  const consent=new URL(start.headers.get("location")!);
  const stateCookie=start.headers.get("set-cookie")!;
  assert.match(stateCookie,/HttpOnly/i);
  assert.doesNotMatch(stateCookie,/Domain=/i);
  assert.equal(consent.searchParams.get("code_challenge_method"),"S256");
  assert.match(consent.searchParams.get("state")!,/^[\w-]{43}$/);

  context.mock.method(globalThis,"fetch",async (url: string,init?: RequestInit)=>{
    if (url==="https://oauth2.googleapis.com/token") {
      assert.ok(init?.body instanceof URLSearchParams);
      const verifier=init.body.get("code_verifier");
      assert.ok(verifier);
      assert.equal(createHash("sha256").update(verifier).digest("base64url"),consent.searchParams.get("code_challenge"));
      return Response.json({access_token:"mock-provider-token"});
    }
    assert.equal(url,"https://openidconnect.googleapis.com/v1/userinfo");
    return Response.json({email:user.email,email_verified:true,sub:"mock-provider-account"});
  });
  const callback=`${base}/auth/google/callback?code=mock-provider-code&state=${consent.searchParams.get("state")}`;
  const bad=await request(callback,{redirect:"manual"});
  assert.equal(bad.status,400);
  const result=await request(callback,{redirect:"manual",headers:{cookie:stateCookie.split(";",1).join("")}});
  assert.equal(result.status,303);
  assert.equal(result.headers.get("location"),"http://localhost:3000/admin");
  assert.equal(result.headers.get("referrer-policy"),"no-referrer");
  assert.equal(result.headers.get("cache-control"),"no-store");
  assert.ok(result.headers.getSetCookie().some(cookie=>cookie.startsWith("news_token=")&&cookie.includes("HttpOnly")));
  assert.equal((await request(`${base}/auth/exchange`,{method:"POST"})).status,404);

  const publicList=await request(`${base}/breaking`).then(response=>response.json());
  assert.deepEqual(publicList.items.map((item:{text:string})=>item.text),["Published item"]);
  assert.equal((await request(`${base}/breaking/admin`)).status,401);
  const adminList=await request(`${base}/breaking/admin`,{headers:{authorization:`Bearer ${createToken(user)}`}}).then(response=>response.json());
  assert.deepEqual(adminList.items.map((item:{text:string})=>item.text),["Published item","Private draft"]);
});
