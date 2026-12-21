const path = require("path");
const dotenv = require("dotenv");

// Load backend/.env regardless of process.cwd()
const envPath = path.resolve(__dirname, "..", ".env");
const result = dotenv.config({ path: envPath, override: true });
if (result.error) {
  if ((result.error as any).code !== "ENOENT") {
    console.warn(`[env] Could not load ${envPath}:`, result.error.message);
  }
} else if (process.env.NODE_ENV !== "production") {
  console.log(`[env] Loaded ${envPath}`);
  console.log(`[env] RESEND_API_KEY set: ${Boolean(process.env.RESEND_API_KEY?.trim())}`);
}
