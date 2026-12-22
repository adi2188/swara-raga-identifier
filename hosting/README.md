# Feedback service

The hosted app uses a Worker and a private D1 binding named `DB`. Only the feedback POST endpoint writes to D1. To review votes, the site owner can ask Codex to inspect the published site's `feedback` table with the Sites connector. There is no public read endpoint. Treat all labels as unverified. A random ID deduplicates retries within a take. A public client can still submit misleading votes. Compare confusion counts and calibration by mode before changing model settings. These votes contain no recordings to train a pitch detector on.

Run `node test-feedback.js` from the repository root using Node 24 to test the handler with the migration in memory. Generate new migrations with `npm ci` and `npm run db:generate` in this directory after editing schema.ts. Keep deployed migrations immutable.

To package, run `node hosting/build.mjs OUTPUT/dist` from the repository root. Include the resulting dist/server/index.js, the hosting/drizzle directory at archive root as drizzle, and .openai/hosting.json with the Site project ID, d1 set to "DB" and r2 set to null. The Worker embeds the static client files from dist. Keep analysis local and never send audio to the feedback endpoint.
