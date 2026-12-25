// Renders the still images in public/stills and the link previews in
// public/social from the live scene. Run `npm run stills` after changing it.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 8099 }, logLevel: "error" });
await server.listen();
const { stops } = await server.ssrLoadModule("/src/data/stops.ts");
const { STILL_SHAPE, STILL_TIME } = await server.ssrLoadModule("/src/scene/keyframes.ts");
const url = "http://127.0.0.1:8099/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
mkdirSync("public/stills", { recursive: true });
mkdirSync("public/social", { recursive: true });

try {
  await Promise.all(
    Object.entries(STILL_SHAPE).map(async ([name, { width, height }]) => {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(`${url}?scene=on`);
      await page.waitForFunction(() => "journey" in window, null, { timeout: 60_000 });
      for (const [index, stop] of stops.entries()) {
        const data = await page.evaluate(
          ([at, time]) => {
            // Arrive a moment early, so whatever moves at this stop is mid-action.
            window.journey.drawFrame(at, time - 3);
            window.journey.drawFrame(at, time);
            return document.querySelector(".backdrop canvas").toDataURL("image/webp", 0.82);
          },
          [index, STILL_TIME],
        );
        writeFileSync(`public/stills/${stop.id}-${name}.webp`, Buffer.from(data.split(",")[1], "base64"));
      }
      await page.close();
    }),
  );

  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.goto(`${url}404`);
  for (const [index, stop] of stops.slice(0, -2).entries()) {
    await card.evaluate(
      async ([id, title, note]) => {
        document.body.innerHTML = `<div style="position:relative;width:1200px;height:630px;color:#f7f3ec"><img src="/stills/${id}-wide.webp" style="position:absolute;width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(transparent 40%,#0e1a28d0)"></div><div style="position:absolute;left:60px;bottom:52px"><h1 style="font-size:104px"></h1><p style="font-size:30px;margin-top:14px"></p></div></div>`;
        document.querySelector("h1").textContent = title;
        document.querySelector("p").textContent = note;
        await Promise.all([document.querySelector("img").decode(), document.fonts.ready]);
      },
      index === 0 ? [stop.id, "Prakyat Shetty", "Full-stack developer in Bangalore"] : [stop.id, stop.label, "Built by Prakyat Shetty"],
    );
    await card.screenshot({ path: `public/social/${index === 0 ? "home" : stop.id}.jpg`, type: "jpeg", quality: 82 });
  }
} finally {
  await browser.close();
  await server.close();
}
