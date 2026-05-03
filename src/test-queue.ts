import { rabbitClient } from './queue/RabbitClient';

async function main() {
  await rabbitClient.connect();

  // 1. CONSUME (fixed name)
  await rabbitClient.consumeRpc('test_queue', async (msg) => {
    console.log('\n[Received Message] ->', msg);
    console.log('RabbitMQ is working perfectly! You can stop this script (Ctrl+C).\n');

    return { ok: true };
  });

  // 2. PUBLISH message
  console.log('\nSending test message in 2 seconds...');

  setTimeout(async () => {
    await rabbitClient.publish('test_queue', {
      hello: 'from the orchestrator!',
      timestamp: Date.now()
    });
  }, 2000);
}

main();