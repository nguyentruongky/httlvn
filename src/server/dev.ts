import app from './app';
import { networkInterfaces } from 'os';

const port = Number(process.env.API_PORT || 3001);

const server = Bun.serve({
  hostname: '0.0.0.0',
  port,
  fetch: app.fetch,
  idleTimeout: 60,
});

const nets = networkInterfaces();
const ips: string[] = [];
for (const name of Object.keys(nets)) {
  for (const net of nets[name]!) {
    if (net.family === 'IPv4' && !net.internal) {
      ips.push(net.address);
    }
  }
}

console.log(`HTKV TP.HCM Hono API server listening on:`);
console.log(`  Local:   http://localhost:${port}`);
for (const ip of ips) {
  console.log(`  Network: http://${ip}:${port}`);
}
