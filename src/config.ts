/**
 * Runtime configuration, read from environment variables.
 * Keeps secrets out of source and centralizes defaults.
 */
export interface Config {
  port: number;
  /** Secret used to verify incoming GitHub webhook signatures. */
  githubWebhookSecret: string | undefined;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env.PORT ?? 3000),
    githubWebhookSecret: env.GITHUB_WEBHOOK_SECRET,
  };
}
