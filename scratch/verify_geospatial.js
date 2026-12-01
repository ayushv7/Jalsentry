/**
 * JalSentry Geospatial Mapping & Incident Intelligence Verification
 * Smart India Hackathon 2026 - Problem Statement 54
 */

const http = require('http');

const BASE_URL = 'http://localhost:5000/api';

function get(path) {
  return new Promise((resolve, reject) => {
    http
      .get(`${BASE_URL}${path}`, (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch (e) {
            resolve({ status: res.statusCode, body });
          }
        });
      })
      .on('error', reject);
  });
}

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(
      `${BASE_URL}${path}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        let resBody = '';
        res.on('data', (chunk) => (resBody += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(resBody) });
          } catch (e) {
            resolve({ status: res.statusCode, body: resBody });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failed++;
  }
}

async function run() {
  console.log('🗺️ Starting JalSentry Geospatial Mapping Verification...\n');

  // 1. Water Source Registry & Metadata (Requirement 1 & 4)
  console.log('--- TEST 1: Water Source Registry & Detail Inspection ---');
  const sourcesRes = await get('/sources');
  assert(sourcesRes.status === 200, 'GET /api/sources returns 200 OK');
  assert(sourcesRes.data.data.length >= 6, `Sources count is >= 6 (found ${sourcesRes.data.data.length})`);

  const s1 = sourcesRes.data.data[0];
  assert(!!s1.id, `Source has valid ID: ${s1.id}`);
  assert(!!s1.qrPayload, `Source has QR identifier: ${s1.qrPayload}`);
  assert(!!s1.type, `Source has type: ${s1.type}`);
  assert(
    typeof s1.location.latitude === 'number' && typeof s1.location.longitude === 'number',
    `Coordinates valid: ${s1.location.latitude}°N, ${s1.location.longitude}°E`
  );
  assert(!!s1.status, `Operational status present: ${s1.status}`);
  assert(!!s1.lastFTKResult, `Latest verified FTK result present (compliance: ${s1.lastFTKResult?.compliance})`);

  // Detailed source endpoint
  const sDetailRes = await get(`/sources/${s1.id}`);
  assert(sDetailRes.status === 200, `GET /api/sources/${s1.id} returns 200 OK`);
  const sDetail = sDetailRes.data.data;
  assert(Array.isArray(sDetail.relatedReports), 'Source detail contains related citizen complaints');
  assert(Array.isArray(sDetail.recentClusters), 'Source detail contains incident history clusters');
  assert(Array.isArray(sDetail.inspectionHistory), 'Source detail contains inspection records');
  assert(Array.isArray(sDetail.resolutionHistory), 'Source detail contains resolution history');
  assert(!!sDetail.responsibleAuthority, 'Source detail includes assigned responsible authority');
  assert(!!sDetail.responsibleAuthority.vwscSecretary, `VWSC authority: ${sDetail.responsibleAuthority.vwscSecretary}`);
  assert(!!sDetail.responsibleAuthority.blockEngineer, `Block AE authority: ${sDetail.responsibleAuthority.blockEngineer}`);

  // 2. Incident Visualization (Requirement 2)
  console.log('\n--- TEST 2: Incident Visualization & Citizen Reports ---');
  const reportsRes = await get('/reports');
  assert(reportsRes.status === 200, 'GET /api/reports returns 200 OK');
  const reports = reportsRes.data.data;
  assert(reports.length > 0, `Loaded ${reports.length} citizen-reported complaints`);

  const hasAssigned = reports.some((r) => r.status === 'assigned');
  const hasInvestigating = reports.some((r) => r.status === 'investigating');
  const hasClosed = reports.some((r) => r.status === 'verified_closed');
  assert(hasAssigned, 'Visualizes reports awaiting inspection');
  assert(hasInvestigating, 'Visualizes reports currently under field investigation');
  assert(hasClosed, 'Visualizes resolved / verified closed incidents');

  // 3. PostGIS ST_DWithin Clustering & Configurable Radius (Requirement 3)
  console.log('\n--- TEST 3: PostGIS ST_DWithin Clustering & Radius Control ---');
  const clustersRes = await get('/clusters?radiusMeters=100');
  assert(clustersRes.status === 200, 'GET /api/clusters?radiusMeters=100 returns 200 OK');
  assert(clustersRes.data.radiusMeters === 100, 'Accepts configurable geographic radius (100m)');

  // Submit report to test clustering vs separation
  const newReport = {
    sourceId: 'JS-RAJ-1084',
    reporterName: 'Anita Sharma',
    reporterPhone: '+91 98765 43210',
    issues: ['chemical_taste'],
    severity: 'high',
    description: 'Distinct metallic taste in Chaupal water tap.',
    location: {
      latitude: 26.9124,
      longitude: 75.7873,
      address: 'Central Village Chaupal',
    },
  };
  const submitRes = await post('/reports', newReport);
  assert(submitRes.status === 201, 'Submit citizen report returns 201 Created');
  assert(
    submitRes.data.data.cluster.sourceId === 'JS-RAJ-1084',
    'Report clustered with Chaupal standpost active cluster'
  );

  // Duplicate submission check
  const dupReport = { ...newReport, description: 'Same metallic taste reported again' };
  const dupRes = await post('/reports', dupReport);
  assert(dupRes.status === 201, 'Duplicate submission processed without crashing');
  assert(
    dupRes.data.data.isPotentialDuplicate === true,
    'Duplicate submission flagged correctly: isPotentialDuplicate: true'
  );

  // Separate nearby water source check:
  // If report is near Chaupal, but explicitly tags JS-RAJ-3319 (PHC connection), it must NOT merge with Chaupal!
  const nearbyOtherSourceReport = {
    sourceId: 'JS-RAJ-3319',
    reporterName: 'Dr. Verma',
    reporterPhone: '+91 94140 12345',
    issues: ['pump_breakdown'],
    severity: 'medium',
    description: 'PHC Tap pressure zero.',
    location: {
      latitude: 26.9205,
      longitude: 75.792,
      address: 'Outpatient Ward, PHC Bagru Rural',
    },
  };
  const phcRes = await post('/reports', nearbyOtherSourceReport);
  assert(phcRes.status === 201, 'Nearby distinct source report accepted');
  assert(
    phcRes.data.data.cluster.sourceId === 'JS-RAJ-3319',
    'Does NOT merge separate nearby water source into Chaupal cluster'
  );

  // 4. Operational Filters (Requirement 6)
  console.log('\n--- TEST 4: Operational Filters ---');
  // Source type filter
  const tapSources = await get('/sources?type=public_tap');
  assert(
    tapSources.data.data.every((s) => s.type === 'public_tap'),
    'Filter by source type "public_tap" matches correctly'
  );

  // Source status filter
  const safeSources = await get('/sources?status=safe');
  assert(
    safeSources.data.data.every((s) => s.status === 'safe'),
    'Filter by source status "safe" matches correctly'
  );

  // Geographic hierarchy filter
  const rajSources = await get('/sources?state=Rajasthan');
  assert(
    rajSources.data.data.every((s) => s.location.state === 'Rajasthan'),
    'Filter by geographic region "Rajasthan" matches correctly'
  );

  // Bounding box filter (bbox=minLat,minLng,maxLat,maxLng)
  const bboxSources = await get('/sources?bbox=26.0,75.0,27.5,76.5');
  assert(
    bboxSources.data.data.length > 0 &&
      bboxSources.data.data.every(
        (s) =>
          s.location.latitude >= 26.0 &&
          s.location.latitude <= 27.5 &&
          s.location.longitude >= 75.0 &&
          s.location.longitude <= 76.5
      ),
    'Geospatial bounding box filter (bbox) queries coordinates accurately'
  );

  // 5. Geographic Coordinates Validation (Requirement 8)
  console.log('\n--- TEST 5: Coordinates Validation ---');
  const invalidGeoReport = {
    reporterName: 'Test Invalid',
    issues: ['foul_odour'],
    severity: 'low',
    description: 'Bad coordinates test',
    location: {
      latitude: 199.99, // Out of bounds
      longitude: -250.0, // Out of bounds
    },
  };
  const invalidGeoRes = await post('/reports', invalidGeoReport);
  assert(
    invalidGeoRes.status === 400 || invalidGeoRes.status === 500,
    'Invalid coordinates rejected by backend with appropriate status code'
  );

  console.log(`\n======================================================`);
  console.log(`🏁 GEOSPATIAL TEST RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log(`======================================================\n`);

  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});

