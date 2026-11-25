import os from "node:os";
import qrcode from "qrcode-terminal";

export interface LanInterface {
  name: string;
  address: string;
  family: "IPv4" | "IPv6";
  internal: boolean;
}

export function generateQrCode(text: string): Promise<string> {
  return new Promise((resolve) => {
    try {
      qrcode.generate(text, { small: true }, (qrString: string) => {
        resolve(qrString);
      });
    } catch {
      resolve("");
    }
  });
}

function isRfc1918(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4) return false;
  const p0 = parts[0] ?? 0;
  const p1 = parts[1] ?? 0;
  if (p0 === 10) return true;
  if (p0 === 172 && p1 >= 16 && p1 <= 31) return true;
  if (p0 === 192 && p1 === 168) return true;
  return false;
}

export function filterAndSortLanInterfaces(interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]>): LanInterface[] {
  const list: LanInterface[] = [];
  for (const [name, netList] of Object.entries(interfaces)) {
    if (!netList) continue;
    for (const net of netList) {
      if (
        !net.internal &&
        (net.family === "IPv4" || (net.family as unknown) === 4) &&
        !net.address.startsWith("169.254.")
      ) {
        list.push({
          name,
          address: net.address,
          family: "IPv4",
          internal: false,
        });
      }
    }
  }

  // Prioritize active RFC1918 subnets and physical adapters (Wi-Fi, Ethernet) over virtual/APIPA adapters
  list.sort((a, b) => {
    const aIsRfc = isRfc1918(a.address) ? 1 : 0;
    const bIsRfc = isRfc1918(b.address) ? 1 : 0;
    if (aIsRfc !== bIsRfc) return bIsRfc - aIsRfc;

    const physicalRegex = /(wi-?fi|wlan|eth|ethernet|en\d)/i;
    const aPhysical = physicalRegex.test(a.name) ? 1 : 0;
    const bPhysical = physicalRegex.test(b.name) ? 1 : 0;
    if (aPhysical !== bPhysical) return bPhysical - aPhysical;

    const virtualRegex = /(vEthernet|loopback|docker)/i;
    const aVirtual = virtualRegex.test(a.name) ? 1 : 0;
    const bVirtual = virtualRegex.test(b.name) ? 1 : 0;
    return aVirtual - bVirtual;
  });

  return list;
}

export function getLocalLanIPs(): LanInterface[] {
  return filterAndSortLanInterfaces(os.networkInterfaces());
}
