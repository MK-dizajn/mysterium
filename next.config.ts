import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/**
 * Adresy počítača v domácej sieti, z ktorých smie telefón otvoriť vývojový
 * server (npm run dev). Čítajú sa z lokálneho súboru .env.local (premenná
 * MYSTERIUM_TELEFON_ADRESY, adresy oddelené čiarkou), ktorý sa necommituje
 * (.gitignore: .env*). Návod: docs/MOBIL-VYVOJOVY-SERVER.md.
 * Povolené sú iba čísla IPv4 (napríklad 192.168.0.120), nič iné.
 */
function getPhoneDevOrigins(): string[] {
  return (process.env.MYSTERIUM_TELEFON_ADRESY ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter((address) => /^\d{1,3}(\.\d{1,3}){3}$/.test(address));
}

const baseConfig: NextConfig = {
  experimental: {
    // Cieľová pamäť Turbopacku (4 GB): nad ňou uvoľňuje vyrovnávaciu pamäť.
    // Je to cieľ, nie tvrdý limit – tvrdú hranicu stráži scripts/memory-guard.mjs.
    turbopackMemoryLimit: 4 * 1024 * 1024 * 1024,
  },
};

/**
 * Povolenie pre telefón platí iba pre vývojový server. Build a hotová verzia
 * (npm run build, npm run test:server) dostanú konfiguráciu bez zmeny.
 */
export default function nextConfig(phase: string): NextConfig {
  if (phase !== PHASE_DEVELOPMENT_SERVER) {
    return baseConfig;
  }

  const phoneOrigins = getPhoneDevOrigins();

  return phoneOrigins.length > 0
    ? { ...baseConfig, allowedDevOrigins: phoneOrigins }
    : baseConfig;
}
