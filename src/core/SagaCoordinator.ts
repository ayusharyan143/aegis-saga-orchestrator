import { Step } from './Step';
import { SagaState } from './SagaState';
import { CompensationStack } from './CompensationStack';
import { redisClient } from '../storage/RedisClient';
import { prisma } from '../storage/DatabaseClient';

export class SagaCoordinator {
  private sagaId: string;
  private state: SagaState = SagaState.PENDING;
  private compensationStack = new CompensationStack();
  private steps: Step[];

  constructor(sagaId: string, steps: Step[]) {
    this.sagaId = sagaId;
    this.steps = steps;
  }

  private async persistState() {
    await redisClient.set(this.sagaId, this.state);
    console.log(`[Redis] Saved state for ${this.sagaId}: ${this.state}`);
  }

  async run(): Promise<void> {
    this.state = SagaState.RUNNING;
    await this.persistState(); 
    console.log('--- Saga Execution Started ---');

    for (const step of this.steps) {
      try {
        console.log(`[Execute] Running step: ${step.id}`);
        
        // 1. Just await it. If the microservice throws an error, 
        // JavaScript will instantly skip to the catch block!
        await step.execute();

        this.compensationStack.push(step);
        console.log(`[Execute] Step ${step.id} confirmed success.`);

      } catch (error: any) {
        console.error(`\n[Logic Failure] ${error.message}`);
        
        this.state = SagaState.COMPENSATING;
        await this.persistState(); 
        
        // Rollback previous steps
        await this.compensationStack.compensateAll(this.sagaId);
        
        this.state = SagaState.ABORTED;
        await this.persistState(); 

        await prisma.auditLog.create({
          data: {
            id: this.sagaId, 
            status: 'ABORTED',
            executionData: { failedAtStep: step.id },
            errorReason: error.message
          }
        });

        // 🚨 NEW CODE: Broadcast the alert to the admin team!
        const { rabbitClient } = require('../queue/RabbitClient');
        rabbitClient.publish('alert_queue', { 
          sagaId: this.sagaId, 
          reason: error.message 
        });
        
        console.log('--- Saga Aborted Safely ---');
        return; 
      }
    }

    this.state = SagaState.COMPLETED;
    await this.persistState(); 

    await prisma.auditLog.create({
      data: {
        id: this.sagaId,
        status: 'COMPLETED',
        executionData: { message: "All steps executed successfully" },
        errorReason: null
      }
    });

    console.log('--- Saga Completed Successfully ---');
  }
}