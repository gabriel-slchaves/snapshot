import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (...parts: string[]) =>
  fs.readFileSync(path.join(root, ...parts), "utf8");

const vercel = JSON.parse(read("vercel.json")) as {
  headers: Array<{
    source: string;
    headers: Array<{ key: string; value: string }>;
  }>;
};
const commonSnippet = read(
  "deploy/nginx/snippets/security-common.conf"
);
const apiSecuritySnippet = read(
  "deploy/nginx/snippets/api-security.conf"
);
const productionWebSnippet = read(
  "deploy/nginx/snippets/web-security-production.conf"
);
const homologWebSnippet = read(
  "deploy/nginx/snippets/web-security-homolog.conf"
);
const apiCacheSnippet = read(
  "deploy/nginx/snippets/api-cache-control.conf"
);
const proxySnippet = read("deploy/nginx/snippets/proxy-headers.conf");
const productionConfig = read(
  "deploy/nginx/conf.d/10-production.conf"
);
const homologConfig = read("deploy/nginx/conf.d/20-homolog.conf");

function serverBlock(config: string, serverName: string) {
  const escaped = serverName.replaceAll(".", "\\.");
  const match = config.match(
    new RegExp(
      `server \\{(?:(?!server \\{)[\\s\\S])*server_name ${escaped};(?:(?!server \\{)[\\s\\S])*\\}`
    )
  );
  return match?.[0] || "";
}

describe("edge security headers", () => {
  it("defines common Nginx policies and strict API CSP", () => {
    for (const expected of [
      'Strict-Transport-Security "max-age=31536000"',
      'X-Content-Type-Options "nosniff"',
      'X-Frame-Options "DENY"',
      "Referrer-Policy",
      "Permissions-Policy",
    ]) {
      expect(commonSnippet).toContain(expected);
    }

    for (const directive of [
      "default-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
      "object-src 'none'",
    ]) {
      expect(apiSecuritySnippet).toContain(directive);
    }
  });

  it("keeps production and homolog web CSP environment-specific", () => {
    for (const [snippet, waOrigin] of [
      [productionWebSnippet, "https://wa.cliniccortex.com.br"],
      [homologWebSnippet, "https://wa-hml.cliniccortex.com.br"],
    ]) {
      for (const source of [
        "default-src 'self'",
        waOrigin,
        "https://connect.facebook.net",
        "https://fonts.googleapis.com",
        "https://fonts.gstatic.com",
        "https://viacep.com.br",
        "https://www.google.com",
        "upgrade-insecure-requests",
      ]) {
        expect(snippet).toContain(source);
      }
    }
    expect(homologWebSnippet).not.toContain(
      "https://wa.cliniccortex.com.br"
    );
  });

  it("maps every HTTPS server to the correct CSP snippet", () => {
    expect(serverBlock(productionConfig, "cliniccortex.com.br")).toContain(
      "web-security-production.conf"
    );
    expect(
      serverBlock(productionConfig, "app.cliniccortex.com.br")
    ).toContain("web-security-production.conf");
    expect(serverBlock(productionConfig, "wa.cliniccortex.com.br")).toContain(
      "api-security.conf"
    );
    expect(
      serverBlock(productionConfig, "adm.cliniccortex.com.br")
    ).toContain("api-security.conf");
    expect(
      serverBlock(homologConfig, "hml-cliniccortex.com.br")
    ).toContain("web-security-homolog.conf");
    expect(
      serverBlock(homologConfig, "hml-app.cliniccortex.com.br")
    ).toContain("web-security-homolog.conf");
    expect(
      serverBlock(homologConfig, "wa-hml.cliniccortex.com.br")
    ).toContain("api-security.conf");
  });

  it("preserves security headers in API cache locations and hides upstream duplicates", () => {
    expect(apiCacheSnippet).toContain("security-common.conf");
    expect(apiCacheSnippet).toContain("api-security.conf");
    expect(apiCacheSnippet).toContain('Cache-Control "no-store"');

    for (const header of [
      "Content-Security-Policy",
      "Strict-Transport-Security",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "X-Content-Type-Options",
    ]) {
      expect(proxySnippet).toContain(`proxy_hide_header ${header}`);
    }
  });

  it("scopes homolog Vercel web headers away from API functions", () => {
    const rule = vercel.headers.find(header => header.source.includes("(?!api"));
    expect(rule).toBeDefined();
    const source = new RegExp(`^${rule!.source}$`);
    expect(source.test("/dashboard")).toBe(true);
    expect(source.test("/api/auth/login")).toBe(false);

    const headers = Object.fromEntries(
      rule!.headers.map(header => [header.key, header.value])
    );
    expect(headers["Strict-Transport-Security"]).toBe("max-age=31536000");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(headers["Permissions-Policy"]).toContain("camera=()");
    expect(headers["Content-Security-Policy"]).toContain(
      "https://wa-hml.cliniccortex.com.br"
    );
  });
});
