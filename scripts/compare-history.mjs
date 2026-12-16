import { preview } from "vite";
import { fixture } from "./fixture.mjs";
import { chromium } from "playwright";
// Pass two production build directories compiled with identical platform flags.
import { resolve } from "node:path";
if (process.argv.length !== 4)
  throw new Error("Provide baseline and candidate build directories");
const servers = await Promise.all(
  process.argv
    .slice(2)
    .map((dir) => resolve(dir))
    .map((outDir, i) =>
      preview({
        build: { outDir },
        preview: { host: "127.0.0.1", port: 4218 + i, strictPort: true },
      }),
    ),
);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (let j = 0; j < 10; j++) {
    const page = await browser.newPage({
      viewport: { width: 1220, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5000);
    await page.addInitScript({
      content:
        "(" +
        fixture.toString() +
        ')({theme:"Nuit",count:5});' +
        `
const base=window.__TAURI_INTERNALS__.invoke;
window.__TAURI_INTERNALS__.invoke=async(cmd,args)=>{
 if(cmd==='workspace'&&args.action.kind==='history'){
 const data=Array.from({length:200},(_,i)=>({role:i%2?'assistant':'user',account:'Atelier',provider:'Codex',created:'2026-12-10 15:04:00',body:'Message **'+i+'** · navigation et projet.'}));
 window.start=performance.now();return data;}
 return base(cmd,args);
};
const obs=new MutationObserver(()=>{if(window.start && document.querySelectorAll('.messages article').length===200){
obs.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>window.elapsed=performance.now()-window.start))}});
obs.observe(document,{subtree:true,childList:true});
`,
    });
    await page.goto(servers[j % 2].resolvedUrls.local[0]);
    await page.getByText("Compris", { exact: true }).click();
    await page
      .getByText(/^Roomify ·/)
      .first()
      .click();
    await page
      .getByText(/^Navigation ·/)
      .first()
      .click();
    await page.waitForFunction(() => window.elapsed > 0);
    await page.waitForTimeout(320);
    const ms = await page.evaluate(async () => {
      const area = document.querySelector(".composer textarea");
      if (!area || area.disabled) return null;
      const set = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      ).set;
      const start = performance.now();
      for (let i = 0; i < 20; i++) {
        set.call(area, "A".repeat(1 + i));
        area.dispatchEvent(new Event("input", { bubbles: true }));
        await Promise.resolve();
      }
      return [performance.now() - start, area.value.length];
    });
    console.log(
      j % 2 ? "after" : "before",
      await page.evaluate(() => window.elapsed),
      ms,
    );
    await page.close();
  }
} finally {
  await browser.close();
  servers.forEach((s) => s.httpServer.close());
}
