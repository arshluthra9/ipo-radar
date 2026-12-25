const baseUrl = (process.env.BASE_URL || 'https://ipo-radar-arshluthra.vercel.app').replace(/\/$/, '');
const checks = [
  { path: '/', expected: [200] },
  { path: '/calendar', expected: [200] },
  { path: '/explorer', expected: [200] },
  { path: '/gmp', expected: [200] },
  { path: '/login', expected: [200] },
  { path: '/how-it-works', expected: [200] },
  { path: '/watchlist', expected: [200], expectedFinalPath: '/login' },
  { path: '/portfolio', expected: [200], expectedFinalPath: '/login' },
  { path: '/admin', expected: [200], expectedFinalPath: '/login' },
];

let failed = 0;
for (const check of checks) {
  try {
    const response = await fetch(new URL(check.path, baseUrl), {
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
      headers: { 'user-agent': 'IPO-RADAR-production-smoke-test/1.0' },
    });
    const sameOrigin = new URL(response.url).hostname === new URL(baseUrl).hostname;
    const finalPath = new URL(response.url).pathname;
    const expectedPathMatches = !check.expectedFinalPath || finalPath === check.expectedFinalPath;
    const ok = check.expected.includes(response.status) && sameOrigin && expectedPathMatches;
    console.log(JSON.stringify({
      level: ok ? 'info' : 'error',
      check: 'route',
      path: check.path,
      status: response.status,
      final_url: response.url,
      same_origin: sameOrigin,
      final_path: finalPath,
      expected_final_path: check.expectedFinalPath || null,
      expected: check.expected,
    }));
    if (!ok) failed++;
    if (check.path === '/' && response.status === 200) {
      for (const header of ['x-content-type-options', 'x-frame-options', 'referrer-policy', 'strict-transport-security']) {
        if (!response.headers.get(header)) {
          console.error(JSON.stringify({ level: 'error', check: 'security_header', header, missing: true }));
          failed++;
        }
      }
    }
  } catch (error) {
    console.error(JSON.stringify({
      level: 'error',
      check: 'route',
      path: check.path,
      message: error instanceof Error ? error.message : String(error),
    }));
    failed++;
  }
}

if (failed) {
  console.error(`IPO RADAR smoke test failed: ${failed} check(s).`);
  process.exit(1);
}
console.log('IPO RADAR smoke test passed.');
