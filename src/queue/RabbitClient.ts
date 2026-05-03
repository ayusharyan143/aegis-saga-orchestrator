import * as amqp from 'amqplib';
import { randomUUID } from 'crypto';

export class RabbitClient {
  private connection!: amqp.Connection;
  private channel!: amqp.Channel;

  // 1. Connect to RabbitMQ
  async connect() {
    this.connection = await amqp.connect('amqp://localhost');
    this.channel = await this.connection.createChannel();
    console.log('[RabbitMQ] Connected successfully.');
  }

  async publish(queueName: string, message: any): Promise<void> {
    this.channel.sendToQueue(
      queueName,
      Buffer.from(JSON.stringify(message)),
      {
        persistent: true
      }
    );
    console.log(`[RabbitMQ] Published message to '${queueName}'`);
  }

  // 2. The Orchestrator Method (With Timeout & Cleanup)
  async rpc(queueName: string, message: any, timeoutMs: number = 5000): Promise<any> {
    return new Promise(async (resolve, reject) => {
      const correlationId = randomUUID();
      const replyQueue = await this.channel.assertQueue('', { exclusive: true });

      // --- FAANG FEATURE: Timeout Mechanism ---
      const timeoutId = setTimeout(async () => {
        await this.channel.deleteQueue(replyQueue.queue);
        reject(new Error(`[Timeout] Microservice '${queueName}' did not respond in ${timeoutMs}ms.`));
      }, timeoutMs);

      // Listen for the specific reply
      this.channel.consume(replyQueue.queue, async (msg) => {
        if (msg && msg.properties.correlationId === correlationId) {
          clearTimeout(timeoutId); // Cancel the timeout clock

          const response = JSON.parse(msg.content.toString());
          
          // Clean up FIRST to prevent memory leaks
          this.channel.ack(msg);
          await this.channel.deleteQueue(replyQueue.queue);

          // Unbox the payload for the Orchestrator
          if (response.status === 'ERROR') {
            reject(new Error(response.error));
          } else {
            resolve(response.data);
          }
        }
      });

      // Send the request
      this.channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
        correlationId: correlationId,
        replyTo: replyQueue.queue
      });
      
      console.log(`[RabbitMQ] Sent RPC Request to '${queueName}'`);
    });
  }

  // 3. The Microservice Worker Method
  async consumeRpc(queueName: string, handler: (data: any) => Promise<any>) {
    await this.channel.assertQueue(queueName, { durable: true });
    console.log(`[RabbitMQ] Microservice listening on '${queueName}'`);

    this.channel.consume(queueName, async (msg) => {
      if (msg && msg.properties.replyTo && msg.properties.correlationId) {
        const requestData = JSON.parse(msg.content.toString());
        let responsePayload;

        try {
          const result = await handler(requestData);
          // Box the payload safely
          responsePayload = { status: 'SUCCESS', data: result };
        } catch (error: any) {
          responsePayload = { status: 'ERROR', error: error.message };
        }

        this.channel.sendToQueue(
          msg.properties.replyTo,
          Buffer.from(JSON.stringify(responsePayload)),
          { correlationId: msg.properties.correlationId }
        );
        
        this.channel.ack(msg);
      }
    });
  }

  // 5. Fire-and-Forget Consumer (Pub/Sub - No reply expected)
  async consume(queueName: string, handler: (data: any) => Promise<void>) {
    await this.channel.assertQueue(queueName, { durable: true });
    
    this.channel.consume(queueName, async (msg) => {
      if (msg) {
        const data = JSON.parse(msg.content.toString());
        await handler(data);
        this.channel.ack(msg); // Acknowledge receipt, but don't send a reply
      }
    });
  }

  // 4. Close connection cleanly
  async close() {
    await this.channel.close();
    await this.connection.close();
  }
}

export const rabbitClient = new RabbitClient();