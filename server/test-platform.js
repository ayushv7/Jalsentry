// End-to-end verification suite for the JalSentry API.
// Runs against a live server: API_URL (default http://localhost:5000/api).
const assert = require('assert');

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

async function call(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function login(username, password) {
  const { status, json } = await call('POST', '/auth/login', { body: { username, password } });
  assert.strictEqual(status, 200, `login failed for ${username}`);
  return json.token;
}

const FTK_INITIAL = { ph: 8.8, turbidity: 6.5, tds: 480, residualChlorine: 0.0, coliformH2S: 'Positive', nitrate: 25, fluoride: 0.9 };
const FTK_POST = { ph: 7.3, turbidity: 0.9, tds: 420, residualChlorine: 0.5, coliformH2S: 'Negative', nitrate: 22, fluoride: 0.9 };

async function runTests() {
  console.log('Running JalSentry verification suite against', BASE_URL, '\n');

  console.log('Test 1: Health check');
  const health = await call('GET', '/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.json.status, 'online');
  assert.strictEqual(health.json.problemStatement, 54);

  const admin = await login('admin@jalsentry.gov.in', 'admin123');
  const inspector = await login('inspector@jalsentry.gov.in', 'inspector123');
  const worker = await login('worker@jalsentry.gov.in', 'worker123');
  const citizen = await login('citizen@jalsentry.gov.in', 'citizen123');

  const reset = await call('POST', '/authority/reset-demo');
  assert.strictEqual(reset.status, 200);
  console.log('  ✓ online, demo data reset to a clean state\n');

  console.log('Test 2: Water source registry');
  const sources = await call('GET', '/sources');
  assert.strictEqual(sources.json.success, true);
  assert(sources.json.count >= 6, 'Must contain at least 6 seed sources');
  console.log(`  ✓ ${sources.json.count} registered water sources\n`);

  console.log('Test 3: Access control');
  assert.strictEqual((await call('GET', '/reports')).status, 401, 'report list needs a token');
  assert.strictEqual((await call('GET', '/reports', { token: citizen })).status, 403, 'citizens cannot list reports');
  assert.strictEqual((await call('POST', '/sources', { body: { id: 'JS-TST-0001' } })).status, 401, 'source creation needs a token');
  assert.strictEqual((await call('POST', '/clusters/CLUST-2026-01/assign', { body: { workerId: 'FW-102' } })).status, 401);
  assert.strictEqual((await call('POST', '/clusters/CLUST-2026-01/assign', { token: citizen, body: { workerId: 'FW-102' } })).status, 403);
  assert.strictEqual((await call('POST', '/clusters/CLUST-2026-01/verify-close')).status, 401, 'verify-close without token must be 401');
  assert.strictEqual(
    (await call('POST', '/clusters/CLUST-2026-01/verify-close', { token: citizen })).status,
    403,
    'verify-close with citizen token must be 403'
  );
  assert.strictEqual(
    (await call('POST', '/clusters/CLUST-2026-01/acknowledge', { token: worker })).status,
    403,
    'a worker cannot act on another worker’s order'
  );
  assert.strictEqual((await call('POST', '/clusters/CLUST-2026-01/acknowledge')).status, 401);
  const tracked = await call('GET', '/reports/REP-2026-101');
  assert.strictEqual(tracked.status, 200, 'public tracking stays open');
  assert(!/\d{5}/.test(tracked.json.data.reporterPhone || ''), 'public tracking masks the reporter phone');
  console.log('  ✓ 401 without token, 403 for wrong role or wrong worker, public tracking masked\n');

  console.log('Test 4: Citizen report and ST_DWithin clustering');
  const report = await call('POST', '/reports', {
    body: {
      sourceId: 'JS-RAJ-1084',
      reporterName: 'Sunil Mehra',
      reporterPhone: '+91 99887 76655',
      issues: ['pipe_leakage_sewage', 'health_symptoms'],
      severity: 'critical',
      description: 'Sewage contamination and low pressure.',
      photoUrl: 'https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?w=600',
      location: { latitude: 26.9124, longitude: 75.7873, address: 'Near Chaupal, Bagru Rural' },
    },
  });
  assert.strictEqual(report.status, 201);
  const cluster = report.json.data.cluster;
  assert(cluster, 'Report must be linked to an incident cluster');
  assert(cluster.riskScore >= 80, `Critical issue must yield a high risk score (got ${cluster.riskScore})`);
  console.log(`  ✓ clustered into ${cluster.id} (risk ${cluster.riskScore}/100, SLA ${cluster.slaHours} h)\n`);

  console.log('Test 5: Work-order state machine');
  const assign = await call('POST', `/clusters/${cluster.id}/assign`, { token: admin, body: { workerId: 'FW-102' } });
  assert.strictEqual(assign.status, 200);
  const resolveBody = {
    workerId: 'FW-102',
    workerName: 'Sunita Meena',
    initialFTK: FTK_INITIAL,
    actionTaken: 'Repaired fractured PVC section and administered bleaching powder dose.',
    remedyType: 'shock_chlorination',
    postRepairFTK: FTK_POST,
    notes: 'Signed off with Gram Panchayat representative.',
  };
  const early = await call('POST', `/clusters/${cluster.id}/resolve`, { token: inspector, body: resolveBody });
  assert.strictEqual(early.status, 400, 'assigned -> repaired must be rejected');
  assert.strictEqual((await call('POST', `/clusters/${cluster.id}/acknowledge`, { token: inspector })).status, 200);
  assert.strictEqual((await call('POST', `/clusters/${cluster.id}/start-progress`, { token: inspector })).status, 200);
  console.log('  ✓ illegal jump rejected; assigned -> acknowledged -> in_progress\n');

  console.log('Test 6: Field FTK test and remediation');
  const resolved = await call('POST', `/clusters/${cluster.id}/resolve`, { token: inspector, body: resolveBody });
  assert.strictEqual(resolved.status, 200);
  assert.strictEqual(resolved.json.data.status, 'repaired');
  assert.strictEqual(resolved.json.data.resolution.postRepairFTK.overallVerdict, 'POTABLE_SAFE');
  console.log('  ✓ post-repair potability verified\n');

  console.log('Test 7: Certified closure');
  assert.strictEqual((await call('POST', `/clusters/${cluster.id}/verify-close`, { token: inspector })).status, 403);
  const closed = await call('POST', `/clusters/${cluster.id}/verify-close`, {
    token: admin,
    body: { approvedBy: 'District Executive Engineer' },
  });
  assert.strictEqual(closed.status, 200);
  assert.strictEqual(closed.json.data.status, 'verified_closed');
  assert(closed.json.data.auditTrail.length >= 6, 'Audit trail must log all lifecycle steps');
  console.log(`  ✓ closed by admin, ${closed.json.data.auditTrail.length} audit steps\n`);

  await call('POST', '/authority/reset-demo');
  console.log('All 7 verification tests passed. Demo data reset.');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
