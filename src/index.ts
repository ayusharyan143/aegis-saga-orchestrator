import express from 'express';
import cors from 'cors';
import sagaRoutes from './api/routes/sagaRoutes';
import { connectRedis, redisClient } from './storage/RedisClient';
import { rabbitClient } from './queue/RabbitClient';
import { prisma } from './storage/DatabaseClient';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// 🟢 FIX: Mount ONLY once under /api. 
// If sagaRoutes.ts has router.post('/sagas'), your endpoint is http://localhost:3000/api/sagas
app.use('/api', sagaRoutes);

async function bootstrap() {
  try {
    // 1. Connect Infrastructure
    await connectRedis();
    await rabbitClient.connect();

    // 2. Start Server
    const server = app.listen(PORT, () => {
      console.log(`🚀 Aegis Orchestrator API is running on http://localhost:${PORT}`);
    });

    // 3. Graceful Shutdown (FAANG Signal)
    const shutdown = async () => {
      console.log('\n[System] SIGTERM received. Initiating graceful shutdown...');
      server.close();
      await rabbitClient.close(); 
      await redisClient.disconnect(); 
      await prisma.$disconnect(); 
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();