const dns = require('dns').promises;
const net = require('net');

/**
 * Checks whether an IPv4 or IPv6 address belongs to private, loopback,
 * link-local, carrier-grade NAT, or cloud metadata address space.
 */
function isPrivateIp(ip) {
  if (!ip || typeof ip !== 'string') return true;
  const clean = ip.replace(/^::ffff:/i, '').trim();

  if (clean === '::1' || clean === '::' || clean === '0.0.0.0') return true;

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast/reserved
    return false;
  }

  if (net.isIPv6(clean)) {
    const lower = clean.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // Unique local fc00::/7
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // Link-local fe80::/10
    }
    if (lower.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254'
]);

/**
 * Validates an external URL strictly against SSRF rules.
 * Throws an Error with statusCode = 400 if unsafe or malformed.
 */
async function validateExternalUrl(rawUrl, { resolveDns = true } = {}) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    const err = new Error('Invalid URL format.');
    err.statusCode = 400;
    throw err;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    const err = new Error('Only http and https URLs are permitted.');
    err.statusCode = 400;
    throw err;
  }

  if (parsed.username || parsed.password) {
    const err = new Error('Embedded credentials in URLs are not allowed.');
    err.statusCode = 400;
    throw err;
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    const err = new Error('Access to internal or local network hosts is blocked.');
    err.statusCode = 400;
    throw err;
  }

  if (net.isIP(hostname) && isPrivateIp(hostname)) {
    const err = new Error('Access to private or loopback IP addresses is blocked.');
    err.statusCode = 400;
    throw err;
  }

  if (resolveDns && !net.isIP(hostname)) {
    try {
      const addresses = await dns.lookup(hostname, { all: true });
      if (!addresses || addresses.length === 0) {
        const err = new Error('Could not resolve target hostname.');
        err.statusCode = 400;
        throw err;
      }
      for (const entry of addresses) {
        if (isPrivateIp(entry.address)) {
          const err = new Error('Target domain resolves to a restricted private IP address.');
          err.statusCode = 400;
          throw err;
        }
      }
    } catch (dnsErr) {
      if (dnsErr.statusCode) throw dnsErr;
      const err = new Error('Hostname DNS verification failed.');
      err.statusCode = 400;
      throw err;
    }
  }

  return parsed.toString();
}

module.exports = {
  isPrivateIp,
  validateExternalUrl
};
