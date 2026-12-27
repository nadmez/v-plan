import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

function read(relativePath) {
  return readFileSync(resolve(root, relativePath), "utf8");
}

describe("pre-commit hooks", () => {
  it("runs lint-staged from the Husky pre-commit hook", () => {
    const hookPath = resolve(root, ".husky/pre-commit");
    expect(existsSync(hookPath)).toBe(true);
    expect(read(".husky/pre-commit").trim()).toBe("pnpm exec lint-staged");
  });

  it("formats staged source and markdown files with Prettier", () => {
    const config = JSON.parse(read(".lintstagedrc"));
    expect(config["*.{js,jsx,mjs,css,md,ts,tsx,json}"]).toEqual([
      "prettier --write",
    ]);
  });

  it("installs Husky through the package prepare script", () => {
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.scripts.prepare).toBe("husky");
    expect(pkg.devDependencies.husky).toBeTruthy();
    expect(pkg.devDependencies["lint-staged"]).toBeTruthy();
    expect(pkg.devDependencies.prettier).toBeTruthy();
  });
});
