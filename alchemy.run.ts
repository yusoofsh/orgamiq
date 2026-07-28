import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as Drizzle from "alchemy/Drizzle";
import * as Neon from "alchemy/Neon";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Hyperdrive, NeonDatabase } from "./src/backend/database.ts";

/**
 * The TanStack Start frontend. Deployed as a Cloudflare Worker + static assets
 * by `Cloudflare.Website.Vite`. The Hyperdrive connection is injected directly
 * so TanStack Start server functions can query Postgres with Drizzle — no
 * separate backend Worker.
 */
export class Website extends Cloudflare.Website.Vite<Website>()(
  "Website",
  Effect.map(Hyperdrive, (hyperdrive) => ({
    compatibility: {
      flags: ["nodejs_compat", "enable_request_signal"],
    },
    env: {
      HYPERDRIVE: hyperdrive,
    },
    assets: {
      runWorkerFirst: true,
    },
  })),
) {}

export type WebsiteEnv = Cloudflare.InferEnv<typeof Website>;

export default Alchemy.Stack(
  "Orgamiq",
  {
    providers: Layer.mergeAll(
      Cloudflare.providers(),
      Drizzle.providers(),
      Neon.providers(),
    ),
    state: Alchemy.localState(),
  },
  Effect.gen(function* () {
    const { branch } = yield* NeonDatabase;
    const website = yield* Website;

    return {
      websiteUrl: website.url.as<string>(),
      branchId: branch.branchId,
    };
  }),
);
