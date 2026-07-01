import { createApp } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const app = createApp(config);

app.listen(config.port, () => {
  console.log(`Gremlin listening on http://localhost:${config.port}`);
  if (!config.githubWebhookSecret) {
    console.warn(
      "GITHUB_WEBHOOK_SECRET is not set — /webhook/github will reject all requests.",
    );
  }
});
