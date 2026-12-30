import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import conversationRoutes from './routes/conversations.js';

// Resolve the config relative to this file so `node src/index.js` works from
// either the server folder or server/src.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const app = express();
const port = Number(process.env.PORT) || 5000;
const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const clientBuild = resolve(projectRoot, 'client', 'dist');
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',').map((origin) => origin.trim()) || 'http://localhost:5173' }));
app.use(express.json({ limit: '32kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use('/api/conversations', conversationRoutes);
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(clientBuild));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(join(clientBuild, 'index.html'), (error) => {
      if (error) next(error);
    });
  });
}
app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  console.error(error);
  const status = error.status || (error.name === 'ValidationError' ? 400 : 500);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : error.message });
});

try {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing. Set it in server/.env.');
  await mongoose.connect(process.env.MONGODB_URI);
  app.listen(port, '0.0.0.0', () => console.log(`API listening on port ${port}`));
} catch (error) {
  console.error(`Server startup failed: ${error.message}`);
  process.exit(1);
}
