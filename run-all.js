// Simple zero-dependency dev runner that launches both server and client
const { spawn } = require('child_process');
const path = require('path');

console.log('🌊 Starting JalSentry Platform (SIH 2026 - Team 54)...');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const server = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(__dirname, 'server'),
  stdio: 'inherit',
  shell: true
});

const client = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(__dirname, 'client'),
  stdio: 'inherit',
  shell: true
});

const cleanExit = () => {
  console.log('\n🛑 Shutting down JalSentry...');
  if (isWindows) {
    if (server.pid) spawn('taskkill', ['/pid', server.pid.toString(), '/f', '/t']);
    if (client.pid) spawn('taskkill', ['/pid', client.pid.toString(), '/f', '/t']);
  } else {
    server.kill();
    client.kill();
  }
  process.exit(0);
};

process.on('SIGINT', cleanExit);
process.on('SIGTERM', cleanExit);

