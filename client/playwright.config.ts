import { defineConfig } from '@playwright/test';
import os from 'os';
import path from 'path';

const PORT = Number(process.env.E2E_PORT ?? 5077);

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: {
    command: 'npm start --prefix ../server',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      PORT: String(PORT),
      DATA_DIR: path.join(os.tmpdir(), `jalsentry-e2e-${PORT}`),
      LOGIN_RATE_LIMIT: '1000',
    },
  },
});
