import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://vplan:vplan@127.0.0.1:54329/vplan";

export const auth = betterAuth({
  database: new Pool({ connectionString: databaseUrl }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3000",
  trustedOrigins: [
    "vplan://",
    "exp://",
    "exp://**",
    "exp://192.168.*.*:*/**",
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "http://192.168.0.8:8081",
  ],
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  plugins: [expo()],
});
