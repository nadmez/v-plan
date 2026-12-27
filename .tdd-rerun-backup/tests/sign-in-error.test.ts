import { describe, expect, it } from "vitest";

import { signInErrorMessage } from "../src/lib/sign-in-error";

describe("sign-in error message", () => {
  it("returns the same generic message for a wrong email or password", () => {
    expect(
      signInErrorMessage({ message: "Invalid email or password", status: 401 })
    ).toBe("Giriş yapılamadı. E-posta veya parolayı kontrol edin.");
  });

  it("returns a distinct connection message when the request cannot reach the server", () => {
    expect(signInErrorMessage({ message: "Network request failed" })).toBe(
      "Bağlantı kurulamadı. Yeniden deneyin."
    );
  });
});
