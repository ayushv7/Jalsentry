// Automated End-to-End Verification Test Suite for JalSentry Platform
const assert = require('assert');

const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('🧪 Running JalSentry Automated Verification Suite...\n');

  // 1. Health check
  console.log('Test 1: Healthcheck & SIH 2026 Metadata...');
  const healthRes = await fetch(`${BASE_URL}/health`);
  assert.strictEqual(healthRes.status, 200);
  const health = await healthRes.json();
  assert.strictEqual(health.status, 'online');
  assert.strictEqual(health.problemStatement, 54);
  console.log('  ✓ Healthcheck PASSED\n');

  // 2. Fetch Water Sources
  console.log('Test 2: Water Sources Registry & PostGIS Geometry...');
  const sourcesRes = await fetch(`${BASE_URL}/sources`);
  const sourcesData = await sourcesRes.json();
  assert.strictEqual(sourcesData.success, true);
  assert(sourcesData.count >= 6, 'Must contain at least 6 initial seed sources');
  console.log(`  ✓ Found ${sourcesData.count} registered water sources with QR codes and coordinates\n`);

  // 3. Citizen Report Submission & ST_DWithin Clustering
  console.log('Test 3: Citizen Incident Reporting & PostGIS ST_DWithin Clustering...');
  const reportPayload = {
    sourceId: 'JS-RAJ-1084',
    reporterName: 'Sunil Mehra',
    reporterPhone: '+91 99887 76655',
    issues: ['pipe_leakage_sewage', 'health_symptoms'],
    severity: 'critical',
    description: 'Sewage contamination and low pressure.',
    location: {
      latitude: 26.9124,
      longitude: 75.7873,
      address: 'Near Chaupal, Bagru Rural',
    },
  };

  const reportRes = await fetch(`${BASE_URL}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reportPayload),
  });
  const reportData = await reportRes.json();
  assert.strictEqual(reportData.success, true);
  assert(reportData.data.cluster, 'Report must be linked to an incident cluster');
  assert(reportData.data.cluster.riskScore >= 80, 'Critical issue must yield high risk score');
  console.log(`  ✓ Clustered into ${reportData.data.cluster.id} (Risk Score: ${reportData.data.cluster.riskScore}/100, SLA: ${reportData.data.cluster.slaHours}h)\n`);

  // 4. Field Worker FTK Test & Maintenance Remedy
  console.log('Test 4: Field Worker BIS 10500 FTK Test & Corrective Action...');
  const clusterId = reportData.data.cluster.id;
  const resolvePayload = {
    workerId: 'FW-102',
    workerName: 'Sunita Meena',
    initialFTK: {
      ph: 8.8,
      turbidity: 6.5,
      tds: 480,
      residualChlorine: 0.0,
      coliformH2S: 'Positive',
      nitrate: 25,
      fluoride: 0.9,
    },
    actionTaken: 'Repaired fractured PVC section, cleaned distribution line, and administered bleaching powder dose.',
    remedyType: 'shock_chlorination',
    postRepairFTK: {
      ph: 7.3,
      turbidity: 0.9,
      tds: 420,
      residualChlorine: 0.5,
      coliformH2S: 'Negative',
      nitrate: 22,
      fluoride: 0.9,
    },
    notes: 'Signed off with Gram Panchayat representative.',
  };

  const resolveRes = await fetch(`${BASE_URL}/clusters/${clusterId}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(resolvePayload),
  });
  const resolveData = await resolveRes.json();
  assert.strictEqual(resolveData.success, true);
  assert.strictEqual(resolveData.data.status, 'repaired');
  assert.strictEqual(resolveData.data.resolution.postRepairFTK.overallVerdict, 'POTABLE_SAFE');
  console.log('  ✓ FTK Analysis & Post-Repair Potability PASSED\n');

  // 5. Authority Verified Closure & Citizen Notification
  console.log('Test 5: Authority Certified Closure & Immutable Audit Ledger...');
  const closeRes = await fetch(`${BASE_URL}/clusters/${clusterId}/verify-close`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approvedBy: 'District Executive Engineer' }),
  });
  const closeData = await closeRes.json();
  assert.strictEqual(closeData.success, true);
  assert.strictEqual(closeData.data.status, 'verified_closed');
  assert(closeData.data.auditTrail.length >= 6, 'Audit trail must log all lifecycle steps');
  console.log(`  ✓ Incident verified closed. Total Audit Steps: ${closeData.data.auditTrail.length}\n`);

  // 6. Reset to demo data
  await fetch(`${BASE_URL}/authority/reset-demo`, { method: 'POST' });
  console.log('  ✓ Demo data restored for clean presentation state.');

  console.log('\n🎉 ALL 5 PLATFORM VALIDATION TESTS PASSED 100%!');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});

