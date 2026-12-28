import assert from "node:assert/strict";
import {
  checkExternalUrl,
  createPinnedLookup,
  isPublicIpAddress,
  resolvePublicAddresses,
  UnsafeExternalUrlError,
  validateExternalHttpsUrl,
} from "./external-link-safety.mjs";

for (const address of [
  "0.0.0.0",
  "10.0.0.1",
  "100.64.0.1",
  "127.0.0.1",
  "169.254.169.254",
  "172.16.0.1",
  "192.0.0.1",
  "192.0.2.1",
  "192.168.1.1",
  "198.18.0.1",
  "198.51.100.1",
  "203.0.113.1",
  "224.0.0.1",
  "255.255.255.255",
  "::",
  "::1",
  "::ffff:127.0.0.1",
  "::ffff:7f00:1",
  "::ffff:0:7f00:1",
  "64:ff9b::7f00:1",
  "100::1",
  "2001:100::1",
  "2001:db8::1",
  "2002:7f00:1::",
  "3ffe::1",
  "3fff::1",
  "4000::1",
  "5f00::1",
  "8000::1",
  "fc00::1",
  "fd00::1",
  "fe80::1",
  "fec0::1",
  "ff02::1",
]) {
  assert.equal(isPublicIpAddress(address), false, `${address} must be blocked`);
}

for (const address of [
  "1.1.1.1",
  "8.8.8.8",
  "93.184.216.34",
  "2001:4860:4860::8888",
  "2606:4700:4700::1111",
]) {
  assert.equal(isPublicIpAddress(address), true, `${address} must be public`);
}

for (const url of [
  "http://example.com/",
  "ftp://example.com/",
  "https://user:secret@example.com/",
  "https://localhost/",
  "https://localhost./",
  "https://name.localhost/",
  "https://ⓛocalhost/",
  "https://127.1/",
  "https://0177.0.0.1/",
  "https://2130706433/",
  "https://0x7f000001/",
  "https://[::1]/",
  "https://[::ffff:127.0.0.1]/",
]) {
  assert.throws(
    () => validateExternalHttpsUrl(url),
    UnsafeExternalUrlError,
    `${url} must be rejected`,
  );
}

assert.equal(
  validateExternalHttpsUrl("https://example.com/path#fragment").href,
  "https://example.com/path",
);
assert.equal(
  validateExternalHttpsUrl("https://93.184.216.34/").hostname,
  "93.184.216.34",
);

const publicLookup = async () => [
  { address: "93.184.216.34", family: 4 },
  { address: "2606:2800:220:1:248:1893:25c8:1946", family: 6 },
  { address: "93.184.216.34", family: 4 },
];
assert.deepEqual(
  await resolvePublicAddresses("https://example.com/", publicLookup),
  [
    { address: "93.184.216.34", family: 4 },
    { address: "2606:2800:220:1:248:1893:25c8:1946", family: 6 },
  ],
);

for (const lookup of [
  async () => [{ address: "127.0.0.1", family: 4 }],
  async () => [
    { address: "93.184.216.34", family: 4 },
    { address: "10.0.0.8", family: 4 },
  ],
  async () => [{ address: "fe80::1", family: 6 }],
]) {
  await assert.rejects(
    resolvePublicAddresses("https://example.com/", lookup),
    UnsafeExternalUrlError,
  );
}

let literalLookupCalled = false;
assert.deepEqual(
  await resolvePublicAddresses("https://93.184.216.34/", async () => {
    literalLookupCalled = true;
    return [];
  }),
  [{ address: "93.184.216.34", family: 4 }],
);
assert.equal(literalLookupCalled, false, "IP literals must not trigger DNS");

const pinned = createPinnedLookup({ address: "93.184.216.34", family: 4 });
await new Promise((resolve, reject) => {
  pinned("example.com", {}, (error, address, family) => {
    try {
      assert.ifError(error);
      assert.equal(address, "93.184.216.34");
      assert.equal(family, 4);
      resolve();
    } catch (assertionError) {
      reject(assertionError);
    }
  });
});
await new Promise((resolve, reject) => {
  pinned("example.com", { all: true }, (error, addresses) => {
    try {
      assert.ifError(error);
      assert.deepEqual(addresses, [{ address: "93.184.216.34", family: 4 }]);
      resolve();
    } catch (assertionError) {
      reject(assertionError);
    }
  });
});
assert.throws(
  () => createPinnedLookup({ address: "127.0.0.1", family: 4 }),
  UnsafeExternalUrlError,
);

function createOfflineHarness(responses, dns = {}) {
  const requested = [];
  const resolved = [];
  return {
    requested,
    resolved,
    async request(url, addresses) {
      requested.push({ addresses, url: url.href });
      const response = responses[url.href];
      assert.ok(response, `No offline response configured for ${url.href}`);
      return response;
    },
    async resolveAddresses(url) {
      resolved.push(url.href);
      const addresses = dns[url.hostname] || [
        { address: "93.184.216.34", family: 4 },
      ];
      for (const address of addresses) {
        if (!isPublicIpAddress(address.address)) {
          throw new UnsafeExternalUrlError(
            `${url.hostname} resolved to ${address.address}`,
          );
        }
      }
      return addresses;
    },
  };
}

const redirectHarness = createOfflineHarness({
  "https://start.example/": {
    status: 301,
    location: "https://finish.example/final",
  },
  "https://finish.example/final": { status: 204 },
});
const redirectResult = await checkExternalUrl("https://start.example/", {
  request: redirectHarness.request,
  resolveAddresses: redirectHarness.resolveAddresses,
});
assert.equal(redirectResult.finalUrl, "https://finish.example/final");
assert.equal(redirectResult.followedRedirects, 1);
assert.deepEqual(
  redirectHarness.requested.map((entry) => entry.url),
  ["https://start.example/", "https://finish.example/final"],
);

for (const location of [
  "http://finish.example/",
  "https://localhost/",
  "https://127.0.0.1/",
  "https://[::1]/",
]) {
  const harness = createOfflineHarness({
    "https://start.example/": { status: 302, location },
  });
  await assert.rejects(
    checkExternalUrl("https://start.example/", {
      request: harness.request,
      resolveAddresses: harness.resolveAddresses,
    }),
    UnsafeExternalUrlError,
  );
  assert.equal(harness.requested.length, 1, "unsafe redirect was not fetched");
}

const privateDnsRedirect = createOfflineHarness(
  {
    "https://start.example/": {
      status: 302,
      location: "https://private.example/metadata",
    },
  },
  { "private.example": [{ address: "169.254.169.254", family: 4 }] },
);
await assert.rejects(
  checkExternalUrl("https://start.example/", {
    request: privateDnsRedirect.request,
    resolveAddresses: privateDnsRedirect.resolveAddresses,
  }),
  UnsafeExternalUrlError,
);
assert.deepEqual(
  privateDnsRedirect.requested.map((entry) => entry.url),
  ["https://start.example/"],
);

const doiHarness = createOfflineHarness({
  "https://doi.org/10.1000/example": {
    status: 302,
    location: "http://publisher.example/article",
  },
});
const doiResult = await checkExternalUrl("https://doi.org/10.1000/example", {
  request: doiHarness.request,
  resolveAddresses: doiHarness.resolveAddresses,
});
assert.equal(doiResult.stoppedOnRedirect, true);
assert.deepEqual(
  doiHarness.requested.map((entry) => entry.url),
  ["https://doi.org/10.1000/example"],
);
assert.deepEqual(doiHarness.resolved, ["https://doi.org/10.1000/example"]);

const loopHarness = createOfflineHarness({
  "https://loop.example/": { status: 302, location: "/again" },
  "https://loop.example/again": { status: 302, location: "/" },
});
await assert.rejects(
  checkExternalUrl("https://loop.example/", {
    request: loopHarness.request,
    resolveAddresses: loopHarness.resolveAddresses,
  }),
  /redirect loop/i,
);

console.log(
  "External-link safety tests passed: schemes, IP ranges, DNS answers, pinned lookup, and redirects.",
);
