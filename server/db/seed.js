import { auth } from "../../lib/auth-seed.js";
const trialAccounts = [
  {
    name: "Deneme Bir",
    email: "oyuncu1@vplan.local",
    password: "Deneme1234",
  },
  {
    name: "Deneme Iki",
    email: "oyuncu2@vplan.local",
    password: "Deneme1234",
  },
];
for (const account of trialAccounts) {
  try {
    await auth.api.signUpEmail({
      body: account,
    });
    console.log(`seeded ${account.email}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes("already")) {
      console.log(`already present ${account.email}`);
      continue;
    }
    throw error;
  }
}
