import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { Counter } from "../../database/counter.js";
import { PlayerProfile } from "../player/player.model.js";
import { User } from "./user.model.js";

const app = createApp();
let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await User.init();
  await PlayerProfile.init();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  await PlayerProfile.deleteMany({});
  await Counter.deleteMany({});
});

describe("profile picture", () => {
  it("defaults to the astronaut, can be changed, and rejects unknown avatars", async () => {
    const agent = request.agent(app);
    const registered = await agent
      .post("/api/auth/register")
      .send({ email: "a@example.com", username: "avatar_one", password: "correct-horse-battery" });
    expect(registered.body.user.avatar).toBe("astronaut");

    const changed = await agent.patch("/api/auth/me").send({ avatar: "rocket" });
    expect(changed.status).toBe(200);
    expect(changed.body.user.avatar).toBe("rocket");
    expect(changed.body.user.username).toBe("avatar_one");

    expect((await agent.patch("/api/auth/me").send({ avatar: "hacker" })).status).toBe(400);
    expect((await agent.patch("/api/auth/me").send({})).status).toBe(400);

    const me = await agent.get("/api/auth/me");
    expect(me.body.user.avatar).toBe("rocket");
  });
});
