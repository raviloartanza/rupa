// Apple's iOS Simulator and its Safari, driven over plain WebDriver (safaridriver), with nothing
// installed: what tests/ios/guide-way.mts walks on. macOS only.
import { execFileSync, spawn, spawnSync, type ChildProcess } from "node:child_process";
import { closeSync, cpSync, mkdirSync, openSync, statSync } from "node:fs";
import { homedir } from "node:os";

// By its name: the driver listens on IPv6's loopback alone on some runners.
const DRIVER = "http://localhost:4444";
/** The sizes near the owner's iPhone (428x926), the nearest first. */
const PHONES = ["iPhone-14-Plus", "iPhone-13-Pro-Max", "iPhone-12-Pro-Max", "iPhone-17-Pro-Max", "iPhone-16-Plus"];

export const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
// A command of the simulator that hangs would hold the whole walk, so each is given its time.
const simctl = (...args: string[]) => execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8", timeout: args[0] === "bootstatus" ? 600_000 : 120_000 });

type Runtime = { identifier: string; name: string; version: string; isAvailable: boolean; supportedDeviceTypes: { identifier: string }[] };
type Device = { udid: string; deviceTypeIdentifier: string };

/** A booted phone on the newest iOS the machine has: one that came with the machine, which has
    had its first start already, or else one made here. */
export function boot() {
  const runtime = (JSON.parse(simctl("list", "runtimes", "-j")) as { runtimes: Runtime[] }).runtimes
    .filter((one) => one.isAvailable && one.name.startsWith("iOS"))
    .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))[0];
  const types = PHONES.map((name) => `com.apple.CoreSimulator.SimDeviceType.${name}`);
  const devices = (JSON.parse(simctl("list", "devices", "available", "-j")) as { devices: Record<string, Device[]> }).devices[runtime.identifier] ?? [];
  const found = types.map((type) => devices.find((one) => one.deviceTypeIdentifier === type)).find(Boolean);
  const type = found?.deviceTypeIdentifier ?? types.find((wanted) => runtime.supportedDeviceTypes.some((one) => one.identifier === wanted));
  if (!type) throw new Error(`no large iPhone for ${runtime.name}`);
  const udid = found?.udid ?? simctl("create", "walk", type, runtime.identifier).trim();
  simctl("boot", udid);
  execFileSync("open", ["-a", "Simulator", "--args", "-CurrentDeviceUDID", udid], { timeout: 120_000 });
  simctl("bootstatus", udid, "-b");
  console.log(`simulator: ${type.split(".").at(-1)}, ${runtime.name}, ${found ? "as it came" : "made here"}`);
  return udid;
}

/** Opens Safari on a page, so that its first start is over before it is driven. */
export async function warm(udid: string, url: string) {
  // A phone just booted refuses for a while, on a slow runner for more than a minute.
  for (let attempt = 1; ; attempt++) {
    try {
      simctl("openurl", udid, url);
      break;
    } catch (error) {
      console.log(`openurl attempt ${attempt}: ${error instanceof Error ? error.message.split("\n")[0] : error}`);
      if (attempt === 12) throw error;
      await pause(15_000);
    }
  }
  await pause(30_000);
}

/** Ends Safari, and with it the processes WebKit runs for it. */
export function closeSafari(udid: string) {
  try {
    simctl("terminate", udid, "com.apple.mobilesafari");
  } catch {
    // Safari was not running.
  }
}

/** What each process WebKit runs in the simulator holds of the memory now, as macOS counts it
    against a limit (top's MEM). By its number, so that one replaced is seen. */
export function memory() {
  const running = execFileSync("ps", ["-axo", "pid=,command="], { encoding: "utf8", maxBuffer: 1 << 26 }).split("\n");
  const held = running.flatMap((line) => {
    const found = line.match(/^\s*(\d+)\s+.*(?:CoreSimulator|simruntime).*\/com\.apple\.WebKit\.(WebContent|GPU)\b/);
    if (!found) return [];
    const [, pid, name] = found;
    const told = spawnSync("top", ["-l", "1", "-pid", pid, "-stats", "mem"], { encoding: "utf8", timeout: 30_000 }).stdout ?? "";
    return [`${name} ${pid} ${told.trim().split("\n").at(-1) ?? "?"}`];
  });
  return held.join(", ") || "no WebKit process running";
}

/** Of the simulator's log: Safari, the processes WebKit runs, and what the system says of them. */
const OF_SAFARI = `process == "MobileSafari" OR process BEGINSWITH "com.apple.WebKit" OR process == "ReportCrash"
  OR (process IN {"runningboardd", "SpringBoard", "launchd_sim", "backboardd"} AND (eventMessage CONTAINS[c] "webkit"
  OR eventMessage CONTAINS[c] "safari" OR eventMessage CONTAINS[c] "crash" OR eventMessage CONTAINS[c] "jetsam"
  OR eventMessage CONTAINS[c] "watchdog"))`;
/** Of the machine's own log: what draws for the simulator, and what ends a process. */
const OF_MACHINE = `process == "ReportCrash" OR process CONTAINS "MTLSim" OR process CONTAINS "SimMetal" OR process CONTAINS "SimRender"
  OR (process == "kernel" AND (eventMessage CONTAINS[c] "memorystatus" OR eventMessage CONTAINS[c] "gpu"))
  OR eventMessage CONTAINS "com.apple.WebKit"`;

/** What is known of a Safari or a page that was lost, kept for whoever reads the run: the crash
    reports written since `since`, the simulator's own logs, and the last minutes of its log and
    of the machine's. */
export function evidence(udid: string, folder: string, since: number) {
  mkdirSync(folder, { recursive: true });
  const home = homedir();
  for (const [name, from] of [
    ["reports-of-the-user", `${home}/Library/Logs/DiagnosticReports`],
    ["reports-of-the-machine", "/Library/Logs/DiagnosticReports"],
    ["coresimulator", `${home}/Library/Logs/CoreSimulator/${udid}`],
    ["device", `${home}/Library/Developer/CoreSimulator/Devices/${udid}/data/Library/Logs`],
  ]) {
    try {
      cpSync(from, `${folder}/${name}`, { recursive: true, filter: (one) => statSync(one).isDirectory() || statSync(one).mtimeMs >= since });
    } catch (error) {
      console.log(`${name}: not to be had, ${error instanceof Error ? error.message.split("\n")[0] : error}`);
    }
  }
  const keep = (file: string, command: string, args: string[]) => {
    const out = openSync(`${folder}/${file}`, "w");
    const made = spawnSync(command, args, { stdio: ["ignore", out, out], timeout: 240_000 });
    closeSync(out);
    console.log(`${file}: ${made.error?.message ?? `${Math.round(statSync(`${folder}/${file}`).size / 1024)} KB`}`);
  };
  const last = ["show", "--last", "5m", "--style", "compact", "--predicate"];
  keep("simulator.log", "xcrun", ["simctl", "spawn", udid, "log", ...last, OF_SAFARI, "--info"]);
  keep("machine.log", "log", [...last, OF_MACHINE]);
  keep("processes.txt", "ps", ["-axo", "pid,ppid,rss,etime,stat,command"]);
  keep("memory.txt", "vm_stat", []);
}

/** The whole screen, as the phone shows it. */
export const screenshot = (udid: string, path: string) => void simctl("io", udid, "screenshot", "--type=png", path);

/** Records the screen until the returned stop is called. */
export async function record(udid: string, path: string) {
  const recorder = spawn("xcrun", ["simctl", "io", udid, "recordVideo", "--codec=h264", "--force", path], { stdio: ["ignore", "pipe", "pipe"] });
  let said = "";
  for (const stream of [recorder.stdout!, recorder.stderr!]) stream.on("data", (words) => (said += String(words)));
  for (let turn = 0; turn < 120 && !said.includes("Recording started"); turn++) await pause(500);
  // Said or not, the walk goes on: what was recorded is what there is to see.
  console.log(`recording: ${said.trim() || "nothing said"}`);
  const started = Date.now();
  return {
    started,
    stop: () =>
      new Promise<void>((done) => {
        if (recorder.exitCode !== null) return done();
        const late = setTimeout(() => recorder.kill("SIGKILL"), 60_000);
        recorder.once("exit", () => {
          clearTimeout(late);
          console.log(`recorded: ${said.trim().split("\n").slice(1).join("; ")}`);
          done();
        });
        recorder.kill("SIGINT");
      }),
  };
}

async function ask<T>(method: "GET" | "POST" | "DELETE", path: string, body?: object): Promise<T> {
  const reply = await fetch(DRIVER + path, {
    method,
    headers: { "content-type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(180_000),
  });
  const { value } = (await reply.json()) as { value: T };
  if (!reply.ok) throw new Error(`${method} ${path}: ${JSON.stringify(value)}`);
  return value;
}

/** safaridriver, and one session of the simulator's Safari. */
export async function safari(udid: string) {
  let driver: ChildProcess | undefined;
  let session = "";
  for (let attempt = 1; !session; attempt++) {
    // Started again where it has ended: on a slow runner the first one may not come to listen.
    if (!driver || driver.exitCode !== null) {
      driver = spawn("safaridriver", ["--port", "4444"], { stdio: "inherit" });
      driver.on("exit", (code, signal) => console.log(`safaridriver ended: ${code ?? signal}`));
    }
    await pause(5000);
    try {
      const made = await ask<{ sessionId: string }>("POST", "/session", {
        capabilities: { alwaysMatch: { browserName: "Safari", platformName: "iOS", "safari:useSimulator": true, "safari:deviceUDID": udid } },
      });
      session = made.sessionId;
    } catch (error) {
      console.log(`session attempt ${attempt}: ${error instanceof Error ? error.message.slice(0, 200) : error}`);
      if (attempt === 30) throw error;
      // A driver that answered and still made no session may take Safari for paired from then on:
      // both are started again. One that does not answer yet is left to come to listen.
      if (error instanceof Error && error.message !== "fetch failed") {
        driver.kill();
        driver = undefined;
        closeSafari(udid);
      }
    }
  }
  const at = `/session/${session}`;
  await ask("POST", `${at}/timeouts`, { script: 60_000, pageLoad: 90_000 });

  const run = <T,>(script: string, ...args: unknown[]) => ask<T>("POST", `${at}/execute/sync`, { script, args });
  return {
    run,
    open: (url: string) => ask("POST", `${at}/url`, { url }),
    /** Into the frame the selector names, or back to the page that holds it. */
    enter: async (css: string) => void (await ask("POST", `${at}/frame`, { id: await ask("POST", `${at}/element`, { using: "css selector", value: css }) })),
    leave: () => ask("POST", `${at}/frame/parent`, {}),
    quit: async () => {
      await ask("DELETE", at).catch(() => {});
      driver?.kill();
    },
  };
}
