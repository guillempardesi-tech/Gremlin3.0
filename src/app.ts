import express, { type Express, type Request } from "express";
import { type Config } from "./config.js";
import { verifyGithubSignature } from "./github.js";

/** Augment Express's Request to carry the raw body for signature checks. */
interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

/**
 * Build the Gremlin Express application.
 *
 * Exported separately from the server bootstrap so tests can exercise the
 * routes without binding to a port.
 */
export function createApp(config: Config): Express {
  const app = express();

  // Capture the raw body alongside JSON parsing so we can verify the
  // GitHub webhook HMAC against the exact bytes that were sent.
  app.use(
    express.json({
      verify: (req: RawBodyRequest, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  // Liveness / readiness probe.
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "gremlin", version: "3.0.0" });
  });

  // Root landing route.
  app.get("/", (_req, res) => {
    res.json({ message: "Gremlin is running 🐲" });
  });

  // GitHub webhook receiver.
  app.post("/webhook/github", (req: RawBodyRequest, res) => {
    const signature = req.header("x-hub-signature-256");
    const event = req.header("x-github-event") ?? "unknown";
    const rawBody = req.rawBody ?? Buffer.alloc(0);

    if (!verifyGithubSignature(rawBody, signature, config.githubWebhookSecret)) {
      res.status(401).json({ error: "invalid signature" });
      return;
    }

    // Acknowledge fast; real handlers can dispatch on the event type here.
    console.log(`Received verified GitHub event: ${event}`);
    res.status(202).json({ received: true, event });
  });

  return app;
}
