import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "./env.ts";

/**
 * Drizzle client over the Hyperdrive connection string via postgres.js (the
 * driver Cloudflare recommends for Workers + Hyperdrive; `pg`'s socket/TLS
 * path hangs under the local dev proxy).
 *
 * A new client is created per call — deliberately NOT cached at module scope.
 * Cloudflare Workers forbids reusing I/O objects (sockets, streams) created in
 * one request context from another, and a cached client breaks exactly that
 * rule once the SSR request ends ("Cannot perform I/O on behalf of a
 * different request"). Hyperdrive pools connections upstream, so constructing
 * the client per request is the documented pattern and costs nothing.
 *
 * `prepare: false` — named prepared statements are not supported through
 * Hyperdrive's connection pool.
 */
export const getDb = (): PostgresJsDatabase =>
  drizzle({
    client: postgres(env.HYPERDRIVE.connectionString, {
      prepare: false,
      max: 1,
    }),
  });
