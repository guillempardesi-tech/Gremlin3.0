import crypto from "node:crypto";

/**
 * Verify a GitHub webhook payload against the `X-Hub-Signature-256` header.
 *
 * GitHub signs the raw request body with HMAC-SHA256 using the shared
 * webhook secret and sends it as `sha256=<hex>`. We recompute the digest
 * and compare in constant time.
 *
 * @param rawBody   The exact bytes of the request body.
 * @param signature The value of the `X-Hub-Signature-256` header.
 * @param secret    The shared webhook secret configured on both sides.
 */
export function verifyGithubSignature(
  rawBody: Buffer,
  signature: string | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || !signature) return false;

  const expected =
    "sha256=" +
    crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  const expectedBuf = Buffer.from(expected);
  const signatureBuf = Buffer.from(signature);

  // timingSafeEqual throws if lengths differ, so guard first.
  if (expectedBuf.length !== signatureBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, signatureBuf);
}
