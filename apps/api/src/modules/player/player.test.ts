import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { User } from "../auth/user.model.js";
import { PlayerProfile } from "./player.model.js";

const app = createApp();
let mongod: MongoMemoryServer;

async function signedInAgent() {
  const agent = request.agent(app);
  await agent
    .post("/api/auth/register")
    .send({ email: "p@example.com", username: "player_one", password: "correct-horse-battery" });
  return agent;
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
});

describe("player profile", () => {
  it("requires login", async () => {
    expect((await request(app).get("/api/player")).status).toBe(401);
    expect((await request(app).post("/api/player/missions/complete").send({ missionId: "vegetable-hunt", stars: 3 })).status).toBe(401);
  });

  it("creates an empty profile on first read", async () => {
    const agent = await signedInAgent();
    const res = await agent.get("/api/player");
    expect(res.status).toBe(200);
    expect(res.body.profile.xp).toBe(0);
    expect(res.body.profile.level).toBe(1);
  });

  it("awards XP on the server and unlocks the recipe", async () => {
    const agent = await signedInAgent();
    const res = await agent.post("/api/player/missions/complete").send({ missionId: "vegetable-hunt", stars: 3 });
    expect(res.status).toBe(200);
    expect(res.body.xpGained).toBe(400);
    expect(res.body.profile.unlockedRecipes).toContain("vegetable-curry");
  });

  it("does not pay XP twice for the same stars", async () => {
    const agent = await signedInAgent();
    await agent.post("/api/player/missions/complete").send({ missionId: "vegetable-hunt", stars: 2 });
    const again = await agent.post("/api/player/missions/complete").send({ missionId: "vegetable-hunt", stars: 2 });
    const better = await agent.post("/api/player/missions/complete").send({ missionId: "vegetable-hunt", stars: 3 });
    expect(again.body.xpGained).toBe(0);
    expect(better.body.xpGained).toBe(100);
    expect(better.body.profile.xp).toBe(400);
  });

  it("rejects bad input and unknown missions", async () => {
    const agent = await signedInAgent();
    expect((await agent.post("/api/player/missions/complete").send({ missionId: "vegetable-hunt", stars: 99 })).status).toBe(400);
    expect((await agent.post("/api/player/missions/complete").send({ missionId: "nope", stars: 1 })).status).toBe(404);
  });
});
