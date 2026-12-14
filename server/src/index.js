import { env } from './config/env.js';
import { app } from './app.js';
import { closePool } from './db/pool.js';

if (env.nodeEnv === 'production') {
  console.error('Refusing to start: this training lab must never run with NODE_ENV=production.');
  process.exit(1);
}

if (env.usesPlaceholderPassword) {
  console.warn(
    '[warn] DB_PASSWORD is still the placeholder. Edit database/setup.sql and server/.env, ' +
      'or /api/health will report the database as down.'
  );
}

const server = app.listen(env.port, env.host, () => {
  console.log('');
  console.log('  Security Learning Lab API');
  console.log(`  URL:              http://${env.host}:${env.port}`);
  console.log(`  Environment:      ${env.nodeEnv}`);
  console.log(`  Vulnerable labs:  ${env.vulnerableEnabled ? 'ENABLED' : 'disabled (default)'}`);
  console.log(`  Allowed origins:  ${env.corsOrigins.join(', ')}`);
  console.log('  Loopback only. Do not expose this API to a network.');
  console.log('');
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use. Stop the other process or change PORT.`);
  } else {
    console.error('Server failed to start:', error);
  }
  process.exit(1);
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} received, closing server...`);
  server.close(async () => {
    await closePool().catch(() => {});
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
