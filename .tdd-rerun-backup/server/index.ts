import "./load-env";

import { serve } from "@hono/node-server";

import { app } from "./app";

const port = Number(process.env.PORT ?? 3000);

serve(
  {
    fetch: app.fetch,
    hostname: "0.0.0.0",
    port,
  },
  () => {
    console.log(`v-plan server listening on 0.0.0.0:${port}`);
  }
);
