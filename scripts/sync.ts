// Scheduled catalog sync. Run from cron, a platform scheduler, or:
//   npm run sync
import { syncAll } from "../src/lib/sync";

syncAll()
  .then((n) => {
    console.log(`Sync complete. ${n} products processed.`);
    process.exit(0);
  })
  .catch((e) => {
    console.error("Sync failed:", e);
    process.exit(1);
  });
