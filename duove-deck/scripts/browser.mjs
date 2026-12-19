import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

// Playwright's own Chromium if it's installed; otherwise any Chromium already in its cache
// (from playwright-cli or another project) or on the system, so nothing extra has to be downloaded
export async function launch() {
  try {
    return await chromium.launch();
  } catch {
    const cache = join(homedir(), ".cache", "ms-playwright");
    const found = existsSync(cache)
      ? readdirSync(cache)
          .filter((d) => /^chromium-\d+$/.test(d))
          .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]))
          .map((d) => join(cache, d, "chrome-linux64", "chrome"))
          .find(existsSync)
      : undefined;
    const system = ["/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable"].find(existsSync);
    const executablePath = found ?? system;
    if (!executablePath) throw new Error("No Chromium found. Run: npx playwright install chromium");
    return chromium.launch({ executablePath });
  }
}
