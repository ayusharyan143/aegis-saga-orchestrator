import { rabbitClient } from '../queue/RabbitClient';

async function startAlertService() {
  await rabbitClient.connect();

  console.log('🚨 [Alert Service] Online and monitoring for critical system failures...');

  // 🔥 THE FIX: Using standard 'consume' instead of 'consumeRpc'
  await rabbitClient.consume('alert_queue', async (alertData) => {
    console.log('\n=========================================');
    console.log(`📧 [EMAIL SENT TO ADMIN@AEGIS.COM]`);
    console.log(`⚠️ CRITICAL SAGA FAILURE DETECTED`);
    console.log(`🆔 Saga ID: ${alertData.sagaId}`);
    console.log(`❌ Reason:  ${alertData.reason}`);
    console.log(`⏱️ Time:    ${new Date().toLocaleTimeString()}`);
    console.log('=========================================\n');
  });
}

startAlertService();