import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { WorkflowParser } from '../../core/WorkflowParser';
import { SagaCoordinator } from '../../core/SagaCoordinator';
import { rabbitClient } from '../../queue/RabbitClient'; 
import { redisClient } from '../../storage/RedisClient';
import { prisma } from '../../storage/DatabaseClient';

export class SagaController {
  
  static async startSaga(req: Request, res: Response): Promise<void> {
    try {
      const { steps } = req.body;
      const sagaId = `SAGA_${randomUUID()}`;
      const parser = new WorkflowParser();
      
      // Register actions with data-driven params
      parser.registerAction('BOOK_FLIGHT', async (p) => rabbitClient.rpc('flight_queue', { sagaId, ...p }));
      parser.registerAction('CANCEL_FLIGHT', async (p) => rabbitClient.rpc('flight_refund_queue', { sagaId, ...p }));
      
      parser.registerAction('BOOK_HOTEL', async (p) => rabbitClient.rpc('hotel_queue', { sagaId, ...p }));
      parser.registerAction('CANCEL_HOTEL', async (p) => rabbitClient.rpc('hotel_cancel_queue', { sagaId, ...p }));
      
      parser.registerAction('PROCESS_PAYMENT', async (p) => rabbitClient.rpc('payment_queue', { sagaId, ...p }));
      parser.registerAction('REFUND_PAYMENT', async (p) => rabbitClient.rpc('payment_refund_queue', { sagaId, ...p }));

      const executableSteps = parser.parse({ sagaId, steps }); 
      const saga = new SagaCoordinator(sagaId, executableSteps);
      
      saga.run().catch(err => console.error('Background Execution Error:', err));

      await redisClient.set(sagaId, 'PENDING');
      res.status(202).json({ sagaId, status: 'PENDING' });

    } catch (error: any) {
      console.error('🔥 startSaga Crash:', error.message);
      res.status(500).json({ error: 'Internal Server Error', details: error.message });
    }
  }

  // FIXED: Added missing getSagaStatus method
  static async getSagaStatus(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string; 
      const state = await redisClient.get(id);
      
      if (!state) {
        res.status(404).json({ error: 'Saga not found' });
        return;
      }

      res.status(200).json({ sagaId: id, status: state });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to fetch status' });
    }
  }

  // FIXED: Added missing getAllSagas method
  static async getAllSagas(req: Request, res: Response): Promise<void> {
    try {
      const logs = await prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' }, 
        take: 50 
      });
      res.status(200).json(logs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch saga history' });
    }
  }
}