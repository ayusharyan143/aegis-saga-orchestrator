import { createClient } from 'redis';

export const redisClient = createClient();

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    try {
      await redisClient.connect();
      console.log('[Redis] Connected successfully.');
    } catch (err) {
      console.error('[Redis] Connection failed:', err);
      throw err;
    }
  }
};