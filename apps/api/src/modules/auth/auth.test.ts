import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { User } from "./user.model.js";

const app = createApp();
const good = { email: "Astro@Example.com", username: "astro_one", password: "correct-horse-battery" };
let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await User.init(); // build the unique indexes before testing duplicates
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe("auth", () => {
  it("registers, sets an httpOnly cookie and never returns the password hash", async () => {
    const response = await request(app).post("/api/auth/register").send(good);

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe("astro@example.com");
    expect(JSON.stringify(response.body)).not.toContain("passwordHash");
    expect(String(response.headers["set-cookie"])).toContain("HttpOnly");
  });

  it("rejects a weak password", async () => {
    const response = await request(app).post("/api/auth/register").send({ ...good, password: "short" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a duplicate email or username", async () => {
    await request(app).post("/api/auth/register").send(good);

    const sameEmail = await request(app).post("/api/auth/register").send({ ...good, username: "other_name" });
    const sameName = await request(app)
      .post("/api/auth/register")
      .send({ ...good, email: "other@example.com", username: "ASTRO_ONE" });

    expect(sameEmail.status).toBe(409);
    expect(sameName.status).toBe(409);
  });

  it("logs in with the right password and rejects the wrong one", async () => {
    await request(app).post("/api/auth/register").send(good);

    const ok = await request(app).post("/api/auth/login").send({ email: good.email, password: good.password });
    const bad = await request(app).post("/api/auth/login").send({ email: good.email, password: "wrong-password-1" });
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "whatever-123456" });

    expect(ok.status).toBe(200);
    expect(bad.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body.error.message).toBe(bad.body.error.message);
  });

  it("protects /me and returns the user when logged in", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);

    const agent = request.agent(app);
    await agent.post("/api/auth/register").send(good);
    const me = await agent.get("/api/auth/me");

    expect(me.status).toBe(200);
    expect(me.body.user.username).toBe("astro_one");
  });

  it("invalidates the old token after logout", async () => {
    const registered = await request(app).post("/api/auth/register").send(good);
    const cookie = registered.headers["set-cookie"];

    const logout = await request(app).post("/api/auth/logout").set("Cookie", cookie ?? []);
    const reuse = await request(app).get("/api/auth/me").set("Cookie", cookie ?? []);

    expect(logout.status).toBe(204);
    expect(reuse.status).toBe(401);
  });
});
