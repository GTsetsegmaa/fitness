// @vitest-environment node
import { describe, expect, test } from "vitest";
import { NextRequest } from "next/server";
import {
  getRedirectUrl,
  unstable_doesMiddlewareMatch as doesProxyMatch,
} from "next/experimental/testing/server";
import nextConfig from "../next.config";
import { config, proxy } from "./proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest(`https://fit.example.com${path}`, {
    headers: cookie ? { cookie } : undefined,
  });

// Better Auth's cookie name; over HTTPS it gets the __Secure- prefix.
const SESSION_COOKIE = "__Secure-better-auth.session_token=abc.signature";

describe("proxy", () => {
  test("sends a visitor without a session cookie to /login", () => {
    expect(getRedirectUrl(proxy(request("/exercises")))).toBe("https://fit.example.com/login");
    expect(getRedirectUrl(proxy(request("/")))).toBe("https://fit.example.com/login");
  });

  test("lets a visitor with a session cookie through", () => {
    expect(getRedirectUrl(proxy(request("/exercises", SESSION_COOKIE)))).toBeNull();
  });

  test("never redirects away from /login (no redirect loop)", () => {
    expect(getRedirectUrl(proxy(request("/login")))).toBeNull();
    expect(getRedirectUrl(proxy(request("/login", SESSION_COOKIE)))).toBeNull();
  });
});

describe("proxy matcher", () => {
  const runsOn = (url: string) => doesProxyMatch({ config, nextConfig, url });

  test("runs on pages", () => {
    expect(runsOn("/")).toBe(true);
    expect(runsOn("/exercises")).toBe(true);
  });

  test("skips the auth endpoints and static files", () => {
    expect(runsOn("/api/auth/sign-in/email")).toBe(false);
    expect(runsOn("/_next/static/chunks/app.js")).toBe(false);
    expect(runsOn("/favicon.ico")).toBe(false);
  });
});
