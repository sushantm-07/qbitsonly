import { lookup as defaultLookup } from "node:dns/promises";
import https from "node:https";
import { isIP } from "node:net";

const DEFAULT_MAX_REDIRECTS = 5;
const MAX_LOCATION_LENGTH = 8192;
const redirectStatuses = new Set([301, 302, 303, 307, 308]);

export class UnsafeExternalUrlError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "UnsafeExternalUrlError";
    this.code = "UNSAFE_EXTERNAL_URL";
  }
}

export class ExternalLinkResolutionError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "ExternalLinkResolutionError";
    this.code = "EXTERNAL_LINK_RESOLUTION_ERROR";
  }
}

function ipv4ToNumber(address) {
  const octets = address.split(".");
  if (
    octets.length !== 4 ||
    octets.some(
      (octet) =>
        !/^\d{1,3}$/.test(octet) || Number(octet) < 0 || Number(octet) > 255,
    )
  ) {
    return null;
  }

  return octets.reduce((value, octet) => value * 256 + Number(octet), 0);
}

function ipv4InCidr(value, base, prefixLength) {
  const blockSize = 2 ** (32 - prefixLength);
  return Math.floor(value / blockSize) === Math.floor(base / blockSize);
}

function parseIpv6(address) {
  let candidate = address.toLowerCase();
  if (candidate.includes("%")) return null;

  if (candidate.includes(".")) {
    const finalColon = candidate.lastIndexOf(":");
    if (finalColon === -1) return null;
    const ipv4 = ipv4ToNumber(candidate.slice(finalColon + 1));
    if (ipv4 === null) return null;
    const upper = Math.floor(ipv4 / 65536).toString(16);
    const lower = (ipv4 % 65536).toString(16);
    candidate = `${candidate.slice(0, finalColon)}:${upper}:${lower}`;
  }

  const compressedParts = candidate.split("::");
  if (compressedParts.length > 2) return null;

  const parseSide = (side) => {
    if (!side) return [];
    const groups = side.split(":");
    if (groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) return null;
    return groups.map((group) => Number.parseInt(group, 16));
  };

  const left = parseSide(compressedParts[0]);
  const right = parseSide(compressedParts[1] || "");
  if (!left || !right) return null;

  let groups;
  if (compressedParts.length === 2) {
    const omitted = 8 - left.length - right.length;
    if (omitted < 1) return null;
    groups = [...left, ...Array(omitted).fill(0), ...right];
  } else {
    if (left.length !== 8) return null;
    groups = left;
  }

  return groups.reduce((value, group) => (value << 16n) | BigInt(group), 0n);
}

function ipv6InCidr(value, base, prefixLength) {
  const shift = 128n - BigInt(prefixLength);
  return value >> shift === base >> shift;
}

const blockedIpv4Cidrs = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
].map(([base, prefixLength]) => [ipv4ToNumber(base), prefixLength]);

const blockedIpv6Cidrs = [
  ["::", 96],
  ["::ffff:0:0", 96],
  ["::ffff:0:0:0", 96],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
  ["3ffe::", 16],
  ["5f00::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
].map(([base, prefixLength]) => [parseIpv6(base), prefixLength]);
const globalIpv6UnicastBase = parseIpv6("2000::");

export function normalizedHostname(hostname) {
  let normalized = String(hostname).trim().toLowerCase();
  if (normalized.startsWith("[") && normalized.endsWith("]")) {
    normalized = normalized.slice(1, -1);
  }
  while (normalized.endsWith(".")) normalized = normalized.slice(0, -1);
  return normalized;
}

export function isPublicIpAddress(address) {
  const normalized = normalizedHostname(address);
  const family = isIP(normalized);

  if (family === 4) {
    const value = ipv4ToNumber(normalized);
    return (
      value !== null &&
      !blockedIpv4Cidrs.some(([base, prefixLength]) =>
        ipv4InCidr(value, base, prefixLength),
      )
    );
  }

  if (family === 6) {
    const value = parseIpv6(normalized);
    return (
      value !== null &&
      // The currently allocated global-unicast space is 2000::/3. Treat every
      // other IPv6 block as reserved unless it is explicitly supported later.
      ipv6InCidr(value, globalIpv6UnicastBase, 3) &&
      !blockedIpv6Cidrs.some(([base, prefixLength]) =>
        ipv6InCidr(value, base, prefixLength),
      )
    );
  }

  return false;
}

export function validateExternalHttpsUrl(input) {
  let url;
  try {
    url = input instanceof URL ? new URL(input.href) : new URL(input);
  } catch (error) {
    throw new UnsafeExternalUrlError("External link is not a valid URL.", {
      cause: error,
    });
  }

  if (url.protocol !== "https:") {
    throw new UnsafeExternalUrlError(
      `External links must use HTTPS, not ${
        url.protocol || "an empty scheme"
      }.`,
    );
  }
  if (url.username || url.password) {
    throw new UnsafeExternalUrlError(
      "External links must not contain embedded credentials.",
    );
  }

  const hostname = normalizedHostname(url.hostname);
  if (!hostname) {
    throw new UnsafeExternalUrlError("External link is missing a hostname.");
  }
  if (hostname === "localhost" || hostname.endsWith(".localhost")) {
    throw new UnsafeExternalUrlError(
      `External link hostname is local: ${hostname}.`,
    );
  }

  const family = isIP(hostname);
  if (family && !isPublicIpAddress(hostname)) {
    throw new UnsafeExternalUrlError(
      `External link resolves to a non-public IP address: ${hostname}.`,
    );
  }

  url.hash = "";
  return url;
}

export async function resolvePublicAddresses(urlInput, lookup = defaultLookup) {
  const url = validateExternalHttpsUrl(urlInput);
  const hostname = normalizedHostname(url.hostname);
  const literalFamily = isIP(hostname);

  if (literalFamily) {
    return [{ address: hostname, family: literalFamily }];
  }

  let records;
  try {
    records = await lookup(hostname, { all: true, verbatim: true });
  } catch (error) {
    throw new ExternalLinkResolutionError(
      `Could not resolve external hostname ${hostname}.`,
      { cause: error },
    );
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new ExternalLinkResolutionError(
      `External hostname ${hostname} resolved to no addresses.`,
    );
  }

  const addresses = [];
  const seen = new Set();
  for (const record of records) {
    const address = normalizedHostname(record?.address || "");
    const family = isIP(address);
    if (!family) {
      throw new ExternalLinkResolutionError(
        `External hostname ${hostname} returned an invalid DNS address.`,
      );
    }
    if (!isPublicIpAddress(address)) {
      throw new UnsafeExternalUrlError(
        `External hostname ${hostname} resolved to non-public address ${address}.`,
      );
    }

    const key = `${family}:${address}`;
    if (!seen.has(key)) {
      seen.add(key);
      addresses.push({ address, family });
    }
  }

  return addresses;
}

export function createPinnedLookup(addressRecord) {
  const address = normalizedHostname(addressRecord?.address || "");
  const family = isIP(address);
  if (!family || family !== Number(addressRecord?.family)) {
    throw new ExternalLinkResolutionError(
      "Cannot pin an external request to an invalid address record.",
    );
  }
  if (!isPublicIpAddress(address)) {
    throw new UnsafeExternalUrlError(
      `Cannot pin an external request to non-public address ${address}.`,
    );
  }

  return function pinnedLookup(_hostname, options, callback) {
    if (options && typeof options === "object" && options.all) {
      callback(null, [{ address, family }]);
      return;
    }
    callback(null, address, family);
  };
}

function requestAtAddress(url, addressRecord, signal) {
  return new Promise((resolve, reject) => {
    const hostname = normalizedHostname(url.hostname);
    const options = {
      agent: false,
      headers: {
        accept:
          "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
        "user-agent": "QbitsOnly-Link-Check/1.0 (+https://qbitsonly.com)",
      },
      lookup: createPinnedLookup(addressRecord),
      maxHeaderSize: 32 * 1024,
      method: "GET",
      rejectUnauthorized: true,
      signal,
    };
    if (!isIP(hostname)) options.servername = hostname;

    const request = https.request(url, options, (response) => {
      const rawLocation = response.headers.location;
      const location = Array.isArray(rawLocation)
        ? rawLocation[0]
        : rawLocation;
      const result = {
        location,
        status: response.statusCode || 0,
      };

      // Link validation needs only the status and Location header. Do not
      // download an arbitrary response body from an external server.
      response.destroy();
      resolve(result);
    });
    request.once("error", reject);
    request.end();
  });
}

export async function requestPinnedHttps(urlInput, addresses, { signal } = {}) {
  const url = validateExternalHttpsUrl(urlInput);
  if (!Array.isArray(addresses) || addresses.length === 0) {
    throw new ExternalLinkResolutionError(
      `No validated public address is available for ${url.hostname}.`,
    );
  }

  let finalError;
  for (const address of addresses) {
    try {
      return await requestAtAddress(url, address, signal);
    } catch (error) {
      if (signal?.aborted) throw error;
      finalError = error;
    }
  }
  throw finalError || new Error(`Request failed for ${url.href}.`);
}

export async function checkExternalUrl(
  input,
  {
    maxRedirects = DEFAULT_MAX_REDIRECTS,
    request = requestPinnedHttps,
    resolveAddresses = resolvePublicAddresses,
    signal,
    stopAfterRedirectHosts = new Set(["doi.org"]),
  } = {},
) {
  if (
    !Number.isInteger(maxRedirects) ||
    maxRedirects < 0 ||
    maxRedirects > 10
  ) {
    throw new RangeError("maxRedirects must be an integer from 0 through 10.");
  }

  let url = validateExternalHttpsUrl(input);
  const visited = new Set([url.href]);
  let followedRedirects = 0;

  while (true) {
    const addresses = await resolveAddresses(url);
    const response = await request(url, addresses, { signal });
    const status = Number(response?.status) || 0;
    const location = response?.location;

    if (!redirectStatuses.has(status) || !location) {
      return {
        finalUrl: url.href,
        followedRedirects,
        status,
      };
    }
    if (typeof location !== "string" || location.length > MAX_LOCATION_LENGTH) {
      throw new UnsafeExternalUrlError(
        `External redirect from ${url.hostname} has an invalid Location header.`,
      );
    }

    if (stopAfterRedirectHosts.has(normalizedHostname(url.hostname))) {
      // DOI redirects are deliberately not followed: reaching the DOI resolver
      // proves that the identifier resolves, while publisher bot protection can
      // make the destination misleading. Because no request is made to Location,
      // the redirect cannot become an SSRF hop.
      return {
        finalUrl: url.href,
        followedRedirects,
        status,
        stoppedOnRedirect: true,
      };
    }

    let target;
    try {
      target = validateExternalHttpsUrl(new URL(location, url));
    } catch (error) {
      if (error instanceof UnsafeExternalUrlError) throw error;
      throw new UnsafeExternalUrlError(
        `External redirect from ${url.hostname} is not a valid URL.`,
        { cause: error },
      );
    }

    if (visited.has(target.href)) {
      throw new ExternalLinkResolutionError(
        `External redirect loop detected at ${target.href}.`,
      );
    }

    if (followedRedirects >= maxRedirects) {
      throw new ExternalLinkResolutionError(
        `External link exceeded ${maxRedirects} redirects.`,
      );
    }

    followedRedirects += 1;
    visited.add(target.href);
    url = target;
  }
}
