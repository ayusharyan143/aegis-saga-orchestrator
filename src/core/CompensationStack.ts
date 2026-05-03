import { Step } from './Step';
import { rabbitClient } from '../queue/RabbitClient'; // NEW: Import RabbitMQ

export class CompensationStack {
  private stack: Step[] = [];

  push(step: Step): void {
    this.stack.push(step);
  }

  // NEW: We pass the sagaId so the DLQ knows exactly which trip failed
  async compensateAll(sagaId: string): Promise<void> {
    console.log('\n[Rollback] Initiating compensation process...');
    
    while (this.stack.length > 0) {
      const step = this.stack.pop();
      if (step) {
        try {
          console.log(`[Rollback] Reverting step: ${step.id}`);
          await step.compensate();
        } catch (error: any) {
          // --- FAANG FEATURE: Dead Letter Queue (DLQ) ---
          console.error(`[CRITICAL] Compensation failed for ${step.id}! Pushing to DLQ...`);
          
          await rabbitClient.publish('dead_letter_queue', {
            sagaId: sagaId,
            failedStep: step.id,
            error: error.message,
            timestamp: new Date().toISOString()
          });
        }
      }
    }
    console.log('[Rollback] Compensation complete.\n');
  }
}