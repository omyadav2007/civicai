const path = require('node:path');
const { startServer } = require('next/dist/server/lib/start-server');
const lanMode = process.argv.includes('--lan');

if (lanMode) process.env.NEXT_PUBLIC_CIVICAI_LAN = '1';

// Start Next directly when the Windows environment blocks the CLI's fork.
startServer({
  dir: path.resolve(__dirname, '..'),
  hostname: lanMode ? '0.0.0.0' : '127.0.0.1',
  port: 3000,
  isDev: true,
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
