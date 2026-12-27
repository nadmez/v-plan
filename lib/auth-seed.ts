import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://vplan:vplan@127.0.0.1:54329/vplan";

export const auth = betterAuth({
  database: new Pool({ connectionString: databaseUrl }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3000",
  emailAndPassword: {
    enabled: true,
    disableSignUp: false,
  },
  plugins: [expo()],
});
