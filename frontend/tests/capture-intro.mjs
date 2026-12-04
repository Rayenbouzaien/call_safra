import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const consoleErrors = [];
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
await page.screenshot({ path: "intro-playwright-preview.png" });
await page.waitForTimeout(2400);
await page.screenshot({ path: "intro-final-preview.png" });
await page.mouse.wheel(0, 1650);
await page.waitForTimeout(900);
await page.screenshot({ path: "games-scroll-preview.png" });

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
await mobile.waitForTimeout(4400);
await mobile.screenshot({ path: "mobile-landing-preview.png" });

if (consoleErrors.length) {
  throw new Error(`Browser console errors: ${consoleErrors.join(" | ")}`);
}
await browser.close();
