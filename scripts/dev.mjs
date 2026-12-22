// npm run dev – bezpečné spustenie vývojového servera:
// - iba jeden server naraz, vždy na porte 3000 (keď je obsadený, nespustí sa),
// - limit pamäte pre JavaScript v node (NODE_OPTIONS),
// - strážca pamäte na pozadí (scripts/memory-guard.mjs).
// Zastavenie: npm run stop
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { PROJECT_DIR, isPortInUse } from "./processes.mjs";

if (await isPortInUse(3000)) {
  console.log("Port 3000 je obsadený – už beží iný server. Najprv ho zastav: npm run stop");
  process.exit(1);
}

// Telefón cez Wi-Fi: adresa počítača v domácej sieti musí byť v .env.local
// (MYSTERIUM_TELEFON_ADRESY), inak vývojový server telefón zablokuje.
// Návod: docs/MOBIL-VYVOJOVY-SERVER.md
{
  const envFile = join(PROJECT_DIR, ".env.local");
  // Rovnako ako Next: premenná nastavená v termináli má prednosť pred súborom.
  const allowed = (
    process.env.MYSTERIUM_TELEFON_ADRESY ??
    (existsSync(envFile)
      ? readFileSync(envFile, "utf8").match(/^MYSTERIUM_TELEFON_ADRESY=(.*)$/m)?.[1]
      : undefined) ??
    ""
  )
    .split(",")
    .map((address) => address.trim());
  const homeAddresses = Object.values(networkInterfaces())
    .flat()
    .filter((a) => a && a.family === "IPv4" && !a.internal && /^(192\.168|10)\./.test(a.address))
    .map((a) => a.address);

  for (const address of homeAddresses) {
    console.log(
      allowed.includes(address)
        ? `Telefón (rovnaká Wi-Fi): http://${address}:3000/?dev-odomknut=1`
        : `Adresa ${address} nie je v súbore .env.local – telefón by sa nepripojil. Návod: docs/MOBIL-VYVOJOVY-SERVER.md`
    );
  }
}

const guard = spawn(process.execPath, [join(PROJECT_DIR, "scripts", "memory-guard.mjs")], {
  cwd: PROJECT_DIR,
  detached: true,
  stdio: "ignore",
  windowsHide: true,
});
guard.unref();

const server = spawn(
  process.execPath,
  [join(PROJECT_DIR, "node_modules", "next", "dist", "bin", "next"), "dev", "--port", "3000"],
  {
    cwd: PROJECT_DIR,
    stdio: "inherit",
    env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=4096" },
  }
);

server.on("exit", (code) => process.exit(code ?? 0));
