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

async function newPlayer(n: number) {
  const agent = request.agent(app);
  const response = await agent.post("/api/auth/register").send({
    email: "p" + n + "@example.com",
    username: "player_" + n,
    password: "correct-horse-battery",
  });
  return { agent, response };
}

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

describe("player id", () => {
  it("gives each player a unique, sequential MP id", async () => {
    const first = await newPlayer(1);
    const second = await newPlayer(2);

    expect(first.response.body.user.playerId).toBe("MP-000001");
    expect(second.response.body.user.playerId).toBe("MP-000002");

    const me = await first.agent.get("/api/auth/me");
    expect(me.body.user.playerId).toBe("MP-000001");
  });

  it("does not skip a number when a sign-up fails", async () => {
    await newPlayer(1);
    await request(app)
      .post("/api/auth/register")
      .send({ email: "p1@example.com", username: "other_name", password: "correct-horse-battery" });
    const next = await newPlayer(3);
    expect(next.response.body.user.playerId).toBe("MP-000002");
  });
});

describe("edit profile", () => {
  it("changes the username and rejects a taken or invalid one", async () => {
    const one = await newPlayer(1);
    await newPlayer(2);

    const ok = await one.agent.patch("/api/auth/me").send({ username: "new_name" });
    const taken = await one.agent.patch("/api/auth/me").send({ username: "PLAYER_2" });
    const bad = await one.agent.patch("/api/auth/me").send({ username: "no spaces!" });

    expect(ok.status).toBe(200);
    expect(ok.body.user.username).toBe("new_name");
    expect(ok.body.user.playerId).toBe("MP-000001");
    expect(taken.status).toBe(409);
    expect(bad.status).toBe(400);
  });
});

describe("settings", () => {
  it("requires login", async () => {
    const response = await request(app)
      .put("/api/player/settings")
      .send({ musicVolume: 10, graphics: "low", mouseSensitivity: 3 });
    expect(response.status).toBe(401);
  });

  it("returns defaults, saves new values and rejects bad ones", async () => {
    const { agent } = await newPlayer(1);

    const start = await agent.get("/api/player");
    expect(start.body.profile.settings).toEqual({ musicVolume: 70, graphics: "medium", mouseSensitivity: 5 });

    const saved = await agent.put("/api/player/settings").send({ musicVolume: 20, graphics: "high", mouseSensitivity: 8 });
    expect(saved.status).toBe(200);

    const again = await agent.get("/api/player");
    expect(again.body.profile.settings).toEqual({ musicVolume: 20, graphics: "high", mouseSensitivity: 8 });

    const bad = await agent.put("/api/player/settings").send({ musicVolume: 500, graphics: "ultra", mouseSensitivity: 0 });
    expect(bad.status).toBe(400);
  });
});
