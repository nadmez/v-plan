import Module, { createRequire } from "node:module";
import { useEffect } from "react";
import { vi } from "vitest";

/*
 * Factories for the vi.mock calls of screen tests. vi.mock is hoisted, so the
 * calls stay in the test file:
 *
 *   vi.mock("react-native", async () =>
 *     (await import("./helpers/native-modules")).reactNativeMock()
 *   );
 */

type Load = (this: unknown, request: string, ...rest: unknown[]) => unknown;

const require = createRequire(import.meta.url);

/** Also redirects the CommonJS requires inside packages such as Paper. */
export function reactNativeMock() {
  const web = require("react-native-web");
  const loader = Module as unknown as { _load: Load };
  const originalLoad = loader._load;
  loader._load = function load(request, ...rest) {
    if (request === "react-native") {
      return web;
    }
    if (request.startsWith("react-native/")) {
      try {
        return originalLoad.call(this, request, ...rest);
      } catch {
        const stub = () => web.View;
        return Object.assign(stub, { default: stub });
      }
    }
    return originalLoad.call(this, request, ...rest);
  };
  return import("react-native-web");
}

/** Observable navigation: assert on the spies, set `params` for a route. */
export const navigation = {
  params: {} as Record<string, string>,
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    navigate: vi.fn(),
    back: vi.fn(),
  },
};

export function expoRouterMock() {
  return {
    router: navigation.router,
    useRouter: () => navigation.router,
    useLocalSearchParams: () => navigation.params,
    useFocusEffect: (effect: () => void | (() => void)) =>
      useEffect(effect, [effect]),
    Redirect: ({ href }: { href: string }) => {
      useEffect(() => navigation.router.replace(href), [href]);
      return null;
    },
    Stack: { Screen: () => null },
  };
}
