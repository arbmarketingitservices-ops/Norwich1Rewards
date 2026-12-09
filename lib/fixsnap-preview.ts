const minimumPasswordLength = 24;

export function hasHostedPreviewPassword() {
  return (process.env.FIXSNAP_PREVIEW_PASSWORD?.length ?? 0) >= minimumPasswordLength;
}

export async function hasPreviewAccess(request: Request) {
  const password = process.env.FIXSNAP_PREVIEW_PASSWORD;
  if (!password || password.length < minimumPasswordLength) return false;
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Basic ") || auth.length > 4096) return false;
  const encode = new TextEncoder();
  const [actual, expected] = await Promise.all([
    crypto.subtle.digest("SHA-256", encode.encode(auth.slice(6))),
    crypto.subtle.digest("SHA-256", encode.encode(btoa(String.fromCharCode(...encode.encode(`fixsnap:${password}`))))),
  ]);
  const a = new Uint8Array(actual);
  const b = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}
