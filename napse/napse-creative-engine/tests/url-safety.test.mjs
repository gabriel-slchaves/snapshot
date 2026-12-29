import test from "node:test";
import assert from "node:assert/strict";

import {
  isPublicAddress,
  validateInspectionUrl
} from "../src/lib/url-safety.mjs";

test("isPublicAddress accepts public IPv4 and global IPv6", () => {
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("1.1.1.1"), true);
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});

test("isPublicAddress rejects private, loopback and link-local IPv4", () => {
  for (const address of ["127.0.0.1", "10.0.0.1", "172.16.0.1", "192.168.1.1", "169.254.10.1", "100.64.0.1"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("isPublicAddress rejects reserved, documentation and multicast IPv4", () => {
  for (const address of ["0.0.0.0", "192.0.2.1", "198.51.100.2", "203.0.113.2", "224.0.0.1", "240.0.0.1"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("isPublicAddress rejects loopback, private, link-local and documentation IPv6", () => {
  for (const address of ["::1", "::", "fc00::1", "fe80::1", "2001:db8::1"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("validateInspectionUrl accepts a public HTTP(S) URL", () => {
  const url = validateInspectionUrl("https://example.com/path");
  assert.equal(url.hostname, "example.com");
  assert.equal(url.protocol, "https:");
});

test("validateInspectionUrl rejects local, private, credential and non-web URLs", () => {
  for (const value of [
    "http://localhost",
    "http://127.0.0.1",
    "http://192.168.1.20",
    "http://10.1.2.3",
    "https://user:pass@example.com",
    "file:///etc/passwd",
    "javascript:alert(1)"
  ]) {
    assert.throws(() => validateInspectionUrl(value), undefined, value);
  }
});


test("canonicalizes Instagram inspection links before navigation", () => {
  const url = validateInspectionUrl("https://instagram.com/locabens");
  assert.equal(url.hostname, "www.instagram.com");
});
