const {readFileSync, readdirSync} = require("node:fs");
const path = require("node:path");
const {createHash} = require("node:crypto");
const {execFileSync} = require("node:child_process");
const {Script} = require("node:vm");

const root = path.resolve(__dirname, "../..");
const mechanicalScripts = new Set([
  "items", "enemy-rules", "enemies", "effect-rules", "skill-rules", "subclasses", "skills", "classes", "inventory",
  "state", "shop", "progression", "effects", "combat", "quest-rules", "quests", "locations"
].map(name => `js/${name}.js`));

function digest(files) {
  const hash = createHash("sha256");
  for (const {name, source} of files) hash.update(name).update("\0").update(source).update("\0");
  return hash.digest("hex");
}

function snapshot(projectRoot=root) {
  const html = readFileSync(path.join(projectRoot, "index.html"), "utf8");
  // SIMULATION_STUDIO_DATA_DIR podmienia katalogi data/*.js (szkic z CLI Game Designer Studio) bez zmiany plików gry.
  const dataDir = process.env.SIMULATION_STUDIO_DATA_DIR && path.resolve(process.env.SIMULATION_STUDIO_DATA_DIR);
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="((?:data|js)\/[\w-]+\.js)(?:\?[^\"]*)?"/g)]
    .map(([, name]) => ({name, source: readFileSync(dataDir && name.startsWith("data/") ? path.join(dataDir, path.basename(name)) : path.join(projectRoot, name), "utf8")}));
  const catalogs = scripts.filter(({name}) => name.startsWith("data/"));
  const runtime = readFileSync(path.join(__dirname, "engine-runtime.js"), "utf8");
  const campaign = readFileSync(path.join(__dirname, "campaign-runtime.js"), "utf8");
  const tools = readdirSync(__dirname).filter(name => /\.(?:cjs|js|css|html|bat)$/.test(name) && name !== "engine-runtime.js").sort()
    .map(name => ({name, source: readFileSync(path.join(__dirname, name), "utf8")}));
  let commit = null;
  try {
    commit = execFileSync("git", ["-c", `safe.directory=${projectRoot.replaceAll("\\", "/")}`, "rev-parse", "HEAD"],
      {cwd: projectRoot, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], windowsHide: true}).trim();
  } catch { /* Kopia gry może nie mieć metadanych Git. */ }
  return {scripts, runtime, campaign, meta: {
    version: html.match(/id="gameVersion"[^>]*data-version="([^"]+)"/)?.[1] ?? "nieznana",
    commit, codeHash: digest([{name: "index.html", source: html}, ...scripts.filter(file => !catalogs.includes(file)), ...tools, {name:"engine-runtime.js", source:runtime}]),
    catalogHash: digest(catalogs)
  }};
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6D2B79F5) >>> 0;
    let mixed = Math.imul(value ^ value >>> 15, value | 1);
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
  };
}

function createEngine(input, browserGlobals) {
  const scripts = browserGlobals ? input.scripts : input.scripts.filter(({name}) =>
    name.startsWith("data/") || mechanicalScripts.has(name));
  const program = scripts.map(({name, source}) => `${source}\n// ${name}\n`).join("\n");
  // Each worker has its own game globals. Headless contexts have no DOM, timers, ranking or network API.
  return new Script(`${program}\nconst single = ${input.runtime};\n${input.campaign}\n({...single,...campaign})`, {filename: "simulation-game.js"})
    .runInNewContext({...browserGlobals, seededRandom});
}

module.exports = {root, snapshot, createEngine, seededRandom};
