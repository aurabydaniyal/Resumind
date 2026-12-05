const { AsyncLocalStorage } = require('async_hooks');

const dbContext = new AsyncLocalStorage();

const DEFAULT_ROUTE = Object.freeze({
  platform: 'web',
  primary: 'mongo',
  secondary: 'firebase'
});

const MOBILE_HEADERS = new Set(['mobile', 'flutter', 'android', 'ios', 'app']);
const WEB_HEADERS = new Set(['web', 'browser']);

/**
 * Determines primary and secondary databases per incoming request.
 * - Mobile / Flutter clients -> Firebase 1st, MongoDB backup/mirror
 * - Web clients (and default) -> MongoDB 1st, Firebase backup/mirror
 */
function detectClientPlatform(req = {}) {
  const headers = req.headers || {};
  const rawHeader = String(headers['x-client-platform'] || headers['X-Client-Platform'] || '')
    .trim()
    .toLowerCase();

  if (MOBILE_HEADERS.has(rawHeader)) {
    return { platform: 'mobile', primary: 'firebase', secondary: 'mongo' };
  }
  if (WEB_HEADERS.has(rawHeader)) {
    return { platform: 'web', primary: 'mongo', secondary: 'firebase' };
  }

  const userAgent = String(headers['user-agent'] || headers['User-Agent'] || '');
  const hasBrowserOrigin = Boolean(
    headers.origin || headers.Origin || headers['sec-fetch-mode'] || headers['Sec-Fetch-Mode']
  );

  if (
    /Dart\/|Flutter/i.test(userAgent) ||
    (!hasBrowserOrigin && /okhttp|Dalvik|CFNetwork|Cronet/i.test(userAgent))
  ) {
    return { platform: 'mobile', primary: 'firebase', secondary: 'mongo' };
  }

  return { ...DEFAULT_ROUTE };
}

function getDbRoute() {
  return dbContext.getStore() || DEFAULT_ROUTE;
}

function runWithDbRoute(route, fn) {
  return dbContext.run(route || DEFAULT_ROUTE, fn);
}

module.exports = {
  dbContext,
  DEFAULT_ROUTE,
  detectClientPlatform,
  getDbRoute,
  runWithDbRoute
};
