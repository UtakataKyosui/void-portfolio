import { authorizeUrl, DashboardError, exchange, githubUser } from "./github";
import type { Fetch } from "./github";
import type { DashboardDb } from "./store";
import { DashboardStore } from "./store";

const sessionCookie = "__Host-portfolio-session";
const stateCookie = "__Host-portfolio-oauth";
const oauthSeconds = 600;
const sessionSeconds = 8 * 60 * 60;
const callbackPath = "/api/dashboard/callback";
const tokenPattern = /^[a-zA-Z0-9_-]{43}$/;

export type DashboardEnv = {
  DB?: DashboardDb;
  DASHBOARD_ORIGIN?: string;
  DASHBOARD_OWNER_ID?: string;
  DASHBOARD_GITHUB_CLIENT_ID?: string;
  DASHBOARD_GITHUB_CLIENT_SECRET?: string;
};

export const privateHeaders = {
  "Cache-Control": "no-store, private",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
};

// A native POST form needs the browser to retain its same-origin Origin header.
export const pageHeaders = { ...privateHeaders, "Referrer-Policy": "same-origin" };

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function digest(value: string) {
  return base64url(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))),
  );
}

export function validToken(value: unknown): value is string {
  return typeof value === "string" && tokenPattern.test(value);
}

export function configFor(request: Request, env: DashboardEnv) {
  const origin = new URL(request.url).origin;
  const allowedOrigin =
    /^https:\/\//.test(origin) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);
  const owner = Number(env.DASHBOARD_OWNER_ID);
  if (
    !allowedOrigin ||
    origin !== env.DASHBOARD_ORIGIN ||
    !Number.isSafeInteger(owner) ||
    owner <= 0 ||
    !env.DB ||
    !env.DASHBOARD_GITHUB_CLIENT_ID ||
    !env.DASHBOARD_GITHUB_CLIENT_SECRET
  ) {
    return null;
  }
  return {
    origin,
    owner,
    store: new DashboardStore(env.DB),
    clientId: env.DASHBOARD_GITHUB_CLIENT_ID,
    clientSecret: env.DASHBOARD_GITHUB_CLIENT_SECRET,
  };
}

export type Config = NonNullable<ReturnType<typeof configFor>>;

export function cookie(request: Request, name: string) {
  const found = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((item) => item.trim())
    .filter((item) => item.startsWith(`${name}=`));
  return found.length === 1 ? found[0]?.slice(name.length + 1) : undefined;
}

function setCookie(name: string, value: string, seconds: number) {
  return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${seconds}`;
}

export async function getSession(request: Request, config: Config, now: number) {
  const token = cookie(request, sessionCookie);
  return validToken(token) ? config.store.session(await digest(token), config.owner, now) : null;
}

export function json<T extends object>(data: T, status = 200) {
  const headers = new Headers(privateHeaders);
  if (status === 429) {
    headers.set("Retry-After", "60");
  }
  return Response.json(data, { status, headers });
}

function redirect(location: string, cookies: Array<string> = []) {
  const headers = new Headers({ ...privateHeaders, Location: location });
  for (const value of cookies) {
    headers.append("Set-Cookie", value);
  }
  return new Response(null, { status: 303, headers });
}

export async function startLogin(request: Request, config: Config, now: number) {
  if (request.headers.get("origin") !== config.origin) {
    throw new DashboardError("csrf", 403);
  }
  const ip = await digest(request.headers.get("cf-connecting-ip") ?? "local");
  if (
    !(await config.store.rate(`login:${ip}`, now, 8)) ||
    !(await config.store.rate("login", now, 60))
  ) {
    throw new DashboardError("rate_limited", 429);
  }
  await config.store.prune(now);
  const state = randomToken();
  const verifier = randomToken();
  await config.store.addOauth(await digest(state), verifier, now + oauthSeconds * 1000);
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.origin + callbackPath,
    scope: "repo",
    state,
    code_challenge_method: "S256",
    code_challenge: await digest(verifier),
  });
  return redirect(`${authorizeUrl}?${params}`, [setCookie(stateCookie, state, oauthSeconds)]);
}

export async function finishLogin(
  request: Request,
  config: Config,
  fetcher: Fetch,
  now: () => number,
) {
  const params = new URL(request.url).searchParams;
  const state = params.get("state");
  const code = params.get("code");
  const clearState = setCookie(stateCookie, "", 0);
  if (!validToken(state) || state !== cookie(request, stateCookie)) {
    return redirect("/dashboard?login=invalid", [clearState]);
  }
  const flow = await config.store.takeOauth(await digest(state), now());
  if (!flow || !code || code.length > 512 || params.has("error")) {
    return redirect("/dashboard?login=invalid", [clearState]);
  }
  let user;
  let token;
  try {
    token = await exchange(fetcher, {
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.origin + callbackPath,
      code_verifier: flow.verifier,
    });
    user = token ? await githubUser(fetcher, token) : null;
  } catch {
    return redirect("/dashboard?login=unavailable", [clearState]);
  }
  if (!user || !token) {
    return redirect("/dashboard?login=invalid", [clearState]);
  }
  if (user.id !== config.owner) {
    return redirect("/dashboard?login=denied", [clearState]);
  }
  const existing = await getSession(request, config, now());
  if (existing) {
    await config.store.logout(existing.id);
  }
  const session = randomToken();
  await config.store.addSession(
    {
      id: await digest(session),
      user_id: user.id,
      login: user.login,
      csrf: randomToken(),
      encrypted_token: await sealToken(config, session, token),
    },
    now() + sessionSeconds * 1000,
  );
  return redirect("/dashboard", [clearState, setCookie(sessionCookie, session, sessionSeconds)]);
}

// Neither the D1 session hash nor the client secret alone can decrypt a token.
async function sessionKey(config: Config, session: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(config.clientSecret),
    "HKDF",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode(session),
      info: encoder.encode(
        JSON.stringify(["dashboard-oauth-v1", config.origin, config.clientId, config.owner]),
      ),
    },
    key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function sealToken(config: Config, session: string, token: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await sessionKey(config, session),
    new TextEncoder().encode(token),
  );
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)));
}

export async function githubToken(config: Config, request: Request, encrypted: string) {
  const session = cookie(request, sessionCookie);
  if (!validToken(session)) {throw new DashboardError("unauthenticated", 401);}
  try {
    const data = Uint8Array.from(atob(encrypted), (c) => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: data.slice(0, 12) },
      await sessionKey(config, session),
      data.slice(12),
    );
    return new TextDecoder().decode(plain);
  } catch {
    throw new DashboardError("github_permissions", 403);
  }
}

export function loggedOut() {
  const response = json({ ok: true });
  response.headers.append("Set-Cookie", setCookie(sessionCookie, "", 0));
  return response;
}
