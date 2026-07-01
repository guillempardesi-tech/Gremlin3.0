import { test, describe } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import request from "supertest";
import { createApp } from "./app.js";

const SECRET = "test-secret";
const app = createApp({ port: 0, githubWebhookSecret: SECRET });

function sign(body: string, secret: string): string {
  return "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");
}

describe("Gremlin app", () => {
  test("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.equal(res.body.service, "gremlin");
  });

  test("GET / returns a running message", async () => {
    const res = await request(app).get("/");
    assert.equal(res.status, 200);
    assert.match(res.body.message, /Gremlin is running/);
  });

  test("POST /webhook/github accepts a correctly signed payload", async () => {
    const payload = JSON.stringify({ action: "opened" });
    const res = await request(app)
      .post("/webhook/github")
      .set("Content-Type", "application/json")
      .set("X-GitHub-Event", "issues")
      .set("X-Hub-Signature-256", sign(payload, SECRET))
      .send(payload);

    assert.equal(res.status, 202);
    assert.equal(res.body.received, true);
    assert.equal(res.body.event, "issues");
  });

  test("POST /webhook/github rejects a bad signature", async () => {
    const payload = JSON.stringify({ action: "opened" });
    const res = await request(app)
      .post("/webhook/github")
      .set("Content-Type", "application/json")
      .set("X-GitHub-Event", "issues")
      .set("X-Hub-Signature-256", sign(payload, "wrong-secret"))
      .send(payload);

    assert.equal(res.status, 401);
  });

  test("POST /webhook/github rejects a missing signature", async () => {
    const res = await request(app)
      .post("/webhook/github")
      .set("Content-Type", "application/json")
      .send({ action: "opened" });

    assert.equal(res.status, 401);
  });
});
