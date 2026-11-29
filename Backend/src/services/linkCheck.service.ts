import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP } from "node:net";

// The server fetches user-supplied addresses here, so anything that is not a
// public host must be refused (server-side request forgery).
const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}

export const isPublicAddress = (address: string) => {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  // IPv6: allow only global unicast (2000::/3), which excludes loopback,
  // link-local, unique-local and IPv4-mapped forms.
  // 2002::/16 (6to4) is refused too, as it can wrap a private IPv4 address.
  if (family === 6) {
    return /^[23][0-9a-f]{3}:/i.test(address) && !/^2002:/i.test(address);
  }
  return false;
};

// Checked at connect time, so a hostname cannot change address after the check.
const publicLookup: typeof lookup = ((
  hostname: string,
  options: any,
  callback: any,
) => {
  lookup(hostname, { ...options, all: true }, (error, addresses: any) => {
    if (error) return callback(error);
    if (!addresses.every((a: any) => isPublicAddress(a.address))) {
      return callback(new Error("Address is not public"));
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
}) as typeof lookup;

const request = (url: URL, method: "HEAD" | "GET") =>
  new Promise<{ status: number; location?: string }>((resolve, reject) => {
    // A literal IP skips the lookup hook, so check it here.
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && !isPublicAddress(host)) {
      return reject(new Error("Address is not public"));
    }

    const client = url.protocol === "https:" ? https : http;
    const outgoing = client.request(
      url,
      {
        method,
        lookup: publicLookup,
        signal: AbortSignal.timeout(5000),
        headers: { "user-agent": "Sensei-link-check" },
      },
      (response) => {
        resolve({
          status: response.statusCode ?? 0,
          location: response.headers.location,
        });
        // Only the status matters; never download the body.
        response.destroy();
      },
    );
    outgoing.on("error", reject);
    outgoing.end();
  });

export const isLinkAlive = async (address: string): Promise<boolean> => {
  try {
    let url = new URL(address);

    for (let hop = 0; hop < 5; hop++) {
      if (!["http:", "https:"].includes(url.protocol)) return false;

      let result = await request(url, "HEAD");
      // Some servers reject HEAD but serve the page.
      if (result.status >= 400) result = await request(url, "GET");

      if (result.status >= 300 && result.status < 400 && result.location) {
        url = new URL(result.location, url);
        continue;
      }

      return result.status >= 200 && result.status < 300;
    }

    return false;
  } catch {
    return false;
  }
};
