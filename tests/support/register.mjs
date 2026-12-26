// Test loader (Node strips the TypeScript types itself):
// - "@/..." resolves from the project root, and extensionless imports find their .ts file, as in Next.js;
// - bare imports like next/server find their .js file, as bundlers do;
// - `server-only` (which throws outside a Next.js server bundle) is an empty module;
// - "@/lib/db" is swapped for an in-memory fake (tests/support/fake-db.mjs), so no database is needed.
import { register } from 'node:module'

register('./hooks.mjs', import.meta.url)
