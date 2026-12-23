import { describe, expect, it, vi } from "vitest";
import { rateLimit, securityHeaders } from "./_core/security";

function responseMock() {
  const headers = new Map<string, string | number>();
  return {
    headers,
    setHeader: vi.fn((name: string, value: string | number) => headers.set(name, value)),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
}

describe("security middleware", () => {
  it("sets browser security headers without blocking the request", () => {
    const response = responseMock();
    const next = vi.fn();

    securityHeaders({} as never, response as never, next);

    expect(next).toHaveBeenCalledOnce();
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("Permissions-Policy")).toContain("camera=()");
    expect(response.headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
  });

  it("returns 429 after the configured request budget is exhausted", () => {
    const middleware = rateLimit({ windowMs: 60_000, max: 2 });
    const request = { ip: "198.51.100.10" };
    const first = responseMock();
    const second = responseMock();
    const third = responseMock();
    const next = vi.fn();

    middleware(request as never, first as never, next);
    middleware(request as never, second as never, next);
    middleware(request as never, third as never, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(third.status).toHaveBeenCalledWith(429);
    expect(third.json).toHaveBeenCalledWith({ error: "Too many requests. Please try again later." });
    expect(third.headers.get("Retry-After")).toBeGreaterThan(0);
  });
});
