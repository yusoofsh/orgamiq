import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as Drizzle from "alchemy/Drizzle";
import * as Neon from "alchemy/Neon";
import * as Test from "alchemy/Test/Vitest";
import { describe, expect } from "vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schedule from "effect/Schedule";
import * as HttpClient from "effect/unstable/http/HttpClient";
import * as HttpClientResponse from "effect/unstable/http/HttpClientResponse";
import Stack from "../alchemy.run.ts";

describe.each([true, false])(
  "Orgamiq (dev: %p)",
  (dev) => {
    const { test, beforeAll, afterAll, deploy, destroy } = Test.make({
      providers: Layer.mergeAll(
        Cloudflare.providers(),
        Drizzle.providers(),
        Neon.providers(),
      ),
      state: Alchemy.localState(),
      dev,
    });

    const stack = beforeAll(
      deploy(Stack).pipe(
        Effect.tap((stack) =>
          // Fresh workers.dev URLs take a few seconds to start answering, so
          // fetch with retries until it's ready before we exercise it in tests.
          HttpClient.get(new URL("/", stack.websiteUrl)).pipe(
            Effect.flatMap(HttpClientResponse.filterStatusOk),
            Effect.retry({
              schedule: Schedule.max([
                Schedule.spaced("500 millis"),
                Schedule.recurs(20),
              ]),
            }),
          ),
        ),
      ),
    );
    afterAll.skipIf(!!process.env.NO_DESTROY)(destroy(Stack));

    test(
      "deploys and exposes urls + db identifiers",
      Effect.gen(function* () {
        const { websiteUrl, branchId } = yield* stack;
        expect(typeof websiteUrl).toBe("string");
        expect(typeof branchId).toBe("string");
      }),
    );

    test(
      "home page renders the todos UI over Drizzle/Neon",
      Effect.gen(function* () {
        const { websiteUrl } = yield* stack;
        const res = yield* HttpClient.get(websiteUrl).pipe(
          Effect.flatMap(HttpClientResponse.filterStatusOk),
        );
        const body = yield* res.text;
        // SSR ran the getTodos() loader against Neon via Hyperdrive, so a
        // rendered page proves the whole path (DB reachable, migrations
        // applied, server function executed).
        expect(body).toContain("<html");
        expect(body).toContain("Todos");
      }),
    );
  },
);
