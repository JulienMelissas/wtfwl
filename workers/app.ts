import { createRequestHandler, RouterContextProvider } from "react-router";
import type { ExecutionContext, IncomingRequestCfProperties } from "@cloudflare/workers-types";

import { cloudflareContext, type Env } from "~/context";

const handleRequest = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE
);

export default {
  fetch(request: Request & { cf?: IncomingRequestCfProperties }, env: Env, ctx: ExecutionContext) {
    const context = new RouterContextProvider();
    context.set(cloudflareContext, { env, ctx, cf: request.cf });
    return handleRequest(request, context);
  },
};
