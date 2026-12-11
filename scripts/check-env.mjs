#!/usr/bin/env node
/**
 * Verifies required environment variables are present before building.
 * Usage: node scripts/check-env.mjs
 */
const REQUIRED = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
];

const SERVER_ONLY = ["SUPABASE_SERVICE_ROLE_KEY"];

let failed = false;

for (const name of REQUIRED) {
  if (!process.env[name]) {
    console.error(`✗ Missing required env var: ${name}`);
    failed = true;
  } else {
    console.log(`✓ ${name} is set`);
  }
}

for (const name of SERVER_ONLY) {
  if (!process.env[name]) {
    console.warn(`⚠ ${name} is not set (server-side admin features may be limited)`);
  }
}

if (failed) {
  console.error("\nCopy .env.example to .env.local and fill in your Supabase credentials.");
  process.exit(1);
}

console.log("\nEnvironment check passed.");
