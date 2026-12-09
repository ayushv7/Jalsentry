// Starts a throwaway API server (temp data dir, free port), runs test-platform.js against it, then stops it.
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

async function waitForHealth(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  throw new Error(`Server did not become healthy at ${url}`);
}

(async () => {
  const port = await freePort();
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jalsentry-test-'));
  const server = spawn(process.execPath, [require.resolve('tsx/cli'), 'src/index.ts'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, LOGIN_RATE_LIMIT: '1000', REPORT_RATE_LIMIT: '1000', NODE_ENV: 'test' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const stop = () => {
    server.kill();
    fs.rmSync(dataDir, { recursive: true, force: true });
  };

  try {
    await waitForHealth(`http://localhost:${port}/api/health`);
    const code = await new Promise((resolve) => {
      const tests = spawn(process.execPath, ['test-platform.js'], {
        cwd: root,
        env: { ...process.env, API_URL: `http://localhost:${port}/api` },
        stdio: 'inherit',
      });
      tests.on('exit', resolve);
    });
    stop();
    process.exit(code ?? 1);
  } catch (err) {
    console.error(err);
    stop();
    process.exit(1);
  }
})();
