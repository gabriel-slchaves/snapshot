import { isIP } from "node:net";

function isBlockedIpv4(parts) {
  const [a, b, c] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function expandIpv6(address) {
  const value = address.toLowerCase().split("%")[0];
  if (value.includes(".")) return null;

  const halves = value.split("::");
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(":").filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":").filter(Boolean) : [];
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;

  const all = [...left, ...Array(missing).fill("0"), ...right];
  if (all.length !== 8) return null;

  const numbers = all.map((part) => Number.parseInt(part || "0", 16));
  if (numbers.some((part) => !Number.isInteger(part) || part < 0 || part > 65535)) return null;
  return numbers;
}

function isPublicIpv6(address) {
  const value = address.toLowerCase().split("%")[0];

  if (value.startsWith("::ffff:")) {
    const mapped = value.slice("::ffff:".length);
    if (isIP(mapped) === 4) return isPublicAddress(mapped);
    return false;
  }

  const words = expandIpv6(value);
  if (!words) return false;

  const first = words[0];
  // Only global unicast 2000::/3 is considered routable for this inspector.
  if (first < 0x2000 || first > 0x3fff) return false;

  // Exclude special-purpose/documentation and transition ranges.
  if (first === 0x2001 && (words[1] === 0x0db8 || words[1] === 0x0000 || words[1] === 0x0010)) return false;
  if (first === 0x2002) return false; // 6to4
  return true;
}

export function isPublicAddress(address) {
  const kind = isIP(address);
  if (kind === 4) {
    const parts = address.split(".").map((part) => Number(part));
    return parts.length === 4 && parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) && !isBlockedIpv4(parts);
  }
  if (kind === 6) return isPublicIpv6(address);
  return false;
}

export function validateInspectionUrl(input) {
  const raw = typeof input === "string" ? input.trim() : "";
  if (!raw) throw new Error("Informe a URL do site.");

  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("URL inválida. Informe o endereço completo com HTTP ou HTTPS.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("A inspeção aceita somente HTTP ou HTTPS.");
  }
  if (url.username || url.password) {
    throw new Error("URLs com credenciais embutidas não são permitidas.");
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".home.arpa")
  ) {
    throw new Error("Endereço local ou reservado não pode ser inspecionado.");
  }

  const ipKind = isIP(hostname);
  if (ipKind && !isPublicAddress(hostname)) {
    throw new Error("Endereço IP privado ou reservado não pode ser inspecionado.");
  }

  url.hostname = hostname === "instagram.com" ? "www.instagram.com" : hostname;
  url.hash = "";
  return url;
}
