// Isolated local fixture. No routes, fake accounts or test data in the shipped app.
import { build } from "vite";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
const root = process.env.CAPTURES || "dist/screens";
await mkdir(root, { recursive: true });
const names =
  "AI Bell CardMenu Cubes Generating Glass Glow Liquid MessageBox Peg Pyramid Round Square Star Tabs Toggle Vertical".split(
    " ",
  );
const dir = path.resolve("frontend/src");
const entry = dir + "/__fixtures.jsx";
const { output } = await build({
  configFile: false,
  logLevel: "error",
  esbuild: { jsx: "automatic" },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    {
      name: "fixtures",
      resolveId(id) {
        if (id === entry) return entry;
      },
      load(id) {
        if (id !== entry) return;
        return `import {createRoot} from "react-dom/client"
 import "./tokens.css";import "./global.css"
 ${names.map((name) => "import {" + name + '} from "./components/uiverse/' + name + '.tsx"').join("\n")}
 const widgets={AI:<AI/>,Bell:<Bell aria-label="Notifications"/>,CardMenu:<CardMenu><button className="btn">Épingler</button><button className="btn danger">Retirer</button></CardMenu>,Cubes:<Cubes/>,Generating:<Generating/>,Glass:<Glass>Mon projet</Glass>,Glow:<Glow>Ajouter un compte</Glow>,Liquid:<Liquid percent={63}/>,MessageBox:<MessageBox><textarea aria-label="Message" placeholder="Votre demande"/><div className="row"><button className="btn">+</button><button className="primary btn">Envoyer</button></div></MessageBox>,Peg:<Peg/>,Pyramid:<Pyramid/>,Round:<Round label="Document" value change={()=>{}}/>,Square:<Square label="Effacer le profil" value change={()=>{}}/>,Star:<Star/>,Tabs:<Tabs label="Pages" items={[{name:"Conversation"},{name:"Comptes",count:2}]} index={0} onChange={()=>{}}/>,Toggle:<Toggle label="Thème Nuit" value change={()=>{}}/>,Vertical:<Vertical label="Thème" options={["Windows","Ciel","Nuit"]} value="Ciel" choose={()=>{}}/>}
 const root=createRoot(document.querySelector("#root"))
 window.show=(name,theme,reduced)=>root.render(<div className="app" data-still={reduced} data-theme={theme} style={{display:"grid",gridTemplate:"1fr / 1fr",placeItems:"center",padding:24,background:"var(--base)","--accent":theme==="Ciel"?"#1956a2":theme==="Black"?"#f2f2f2":"#a4cdff"}}>{widgets[name]}</div>)
 `;
      },
    },
  ],
  build: {
    write: false,
    cssCodeSplit: false,
    rollupOptions: { input: entry, output: { inlineDynamicImports: true } },
  },
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 240 } });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.setContent('<div id="root"></div>');
  await page.addStyleTag({
    content: output.find((o) => o.fileName.endsWith(".css")).source,
  });
  await page.addScriptTag({
    content: output.find((o) => o.type === "chunk").code,
  });
  const results = [];
  for (const theme of ["Ciel", "Nuit", "Black"])
    for (const reduced of [false, true]) {
      await page.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      for (const name of names) {
        const stats = await page.evaluate(
          async ({ name, theme, reduced }) => {
            window.show(name, theme, reduced);
            const tick = () =>
              new Promise((done) => requestAnimationFrame(done));
            await tick();
            await tick();
            const el = document.querySelector(".app");
            const visible = el.firstElementChild.getBoundingClientRect();
            const animations = el.getAnimations({ subtree: true }).length;
            const frames = [];
            let last = await tick();
            for (let i = 0; i < (reduced ? 2 : 24); i++) {
              const next = await tick();
              frames.push(next - last);
              last = next;
            }
            return {
              animations,
              visible: visible.width > 0 && visible.height > 0,
              overflow:
                el.scrollWidth > el.clientWidth + 2 ||
                el.scrollHeight > el.clientHeight + 2,
              fps: Math.round(
                (1000 * frames.length) / frames.reduce((a, b) => a + b),
              ),
              p95: Math.round(
                frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)],
              ),
            };
          },
          { name, theme, reduced },
        );
        const id = [theme, name, reduced ? "fixe" : "anime"].join("-");
        await page.screenshot({ path: root + "/" + id + ".png" });
        assert(stats.visible && !stats.overflow, id + JSON.stringify(stats));
        if (reduced) assert.equal(stats.animations, 0, id);
        else if (
          ["AI", "Cubes", "Generating", "Liquid", "Peg", "Pyramid"].includes(
            name,
          )
        )
          assert(stats.animations > 0, id);
        if (!reduced) results.push({ theme, name, ...stats });
      }
    }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
