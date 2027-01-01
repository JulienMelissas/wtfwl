import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  // There are only a few routes, and the weather screens need to work without a connection once loaded
  routeDiscovery: { mode: "initial" },
} satisfies Config;
