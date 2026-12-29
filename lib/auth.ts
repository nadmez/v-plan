import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { Pool } from "pg";

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://vplan:vplan@127.0.0.1:54329/vplan";

const trustedOrigins = [
  "vplan://",
  "exp://",
  "exp://**",
  "exp://192.168.*.*:*/**",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
  "http://192.168.0.8:8081",
];

function isMissingOrNullOrigin(origin: string | null): boolean {
  return origin === null || origin === "" || origin === "null";
}

function isTrustedExpoOrigin(expoOrigin: string): boolean {
  return expoOrigin === "vplan://" || expoOrigin.startsWith("exp://");
}

function withTrustedExpoOrigin(request: Request): Request {
  const headers = new Headers(request.headers);
  headers.set("origin", request.headers.get("expo-origin") ?? "");
  return new Request(request, { headers });
}

const restoreTrustedExpoOrigin = {
  id: "restore-trusted-expo-origin",
  async onRequest(request: Request) {
    if (!isMissingOrNullOrigin(request.headers.get("origin"))) {
      return;
    }

    const expoOrigin = request.headers.get("expo-origin");
    if (!expoOrigin || !isTrustedExpoOrigin(expoOrigin)) {
      return;
    }

    try {
      request.headers.set("origin", expoOrigin);
      return { request };
    } catch {
      return { request: withTrustedExpoOrigin(request) };
    }
  },
};

export const authPool = new Pool({ connectionString: databaseUrl });

export const auth = betterAuth({
  database: authPool,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3000",
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  plugins: [expo(), bearer(), restoreTrustedExpoOrigin],
});
