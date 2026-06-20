import { neon } from "@neondatabase/serverless";

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL;

if (!connectionString && process.env.NODE_ENV === "production") {
  // Only warn — we throw lazily on first query so `next build` doesn't fail
  // when the env var isn't present at build time.
  console.warn("[link-tracker] No DATABASE_URL / POSTGRES_URL set.");
}

// The Neon HTTP driver works in both the Edge and Node.js runtimes because it
// runs queries over fetch() instead of a TCP socket.
export const sql = neon(connectionString ?? "postgres://invalid:invalid@localhost/invalid");

// Lazily create the schema once per serverless instance. CREATE ... IF NOT
// EXISTS is cheap and idempotent, which keeps the "deploy and go" promise.
let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaReady) schemaReady = initSchema();
  return schemaReady;
}

async function initSchema(): Promise<void> {
  await sql`
    create table if not exists links (
      id          serial primary key,
      slug        text unique not null,
      target      text not null,
      created_at  timestamptz not null default now()
    )
  `;
  await sql`
    create table if not exists clicks (
      id          bigserial primary key,
      slug        text not null,
      link_id     integer references links(id) on delete cascade,
      ts          timestamptz not null default now(),
      country     text,
      region      text,
      city        text,
      latitude    double precision,
      longitude   double precision,
      timezone    text,
      browser     text,
      os          text,
      device_type text,
      referrer    text,
      ip_hash     text
    )
  `;
  await sql`create index if not exists clicks_slug_ts_idx on clicks (slug, ts)`;
  await sql`create index if not exists clicks_link_id_idx on clicks (link_id)`;
}
