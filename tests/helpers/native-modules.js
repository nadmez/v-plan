import Module, { createRequire } from "node:module";
import { useEffect, useRef } from "react";
import { vi } from "vitest";
const require = createRequire(import.meta.url);
/** Also redirects the CommonJS requires inside packages such as Paper. */
export function reactNativeMock() {
  const web = require("react-native-web");
  const loader = Module;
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
const focusListeners = new Set();
/** Observable navigation: assert on the spies, set `params` for a route. */
export const navigation = {
  params: {},
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    navigate: vi.fn(),
    back: vi.fn(),
  },
  refocus() {
    for (const listener of focusListeners) {
      listener();
    }
  },
};
export function expoRouterMock() {
  return {
    router: navigation.router,
    useRouter: () => navigation.router,
    useLocalSearchParams: () => navigation.params,
    useFocusEffect: (effect) => {
      const cleanupRef = useRef(undefined);
      useEffect(() => {
        const run = () => {
          if (typeof cleanupRef.current === "function") {
            cleanupRef.current();
          }
          cleanupRef.current = effect();
        };
        run();
        focusListeners.add(run);
        return () => {
          focusListeners.delete(run);
          if (typeof cleanupRef.current === "function") {
            cleanupRef.current();
            cleanupRef.current = undefined;
          }
        };
      }, [effect]);
    },
    Redirect: ({ href }) => {
      useEffect(() => navigation.router.replace(href), [href]);
      return null;
    },
    Stack: { Screen: () => null },
  };
}
