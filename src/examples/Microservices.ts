import { rabbitClient } from '../queue/RabbitClient';

const USER_BALANCE = 500;

async function startMicroservices() {
  await rabbitClient.connect();

  // 1. Flight Service
  await rabbitClient.consumeRpc('flight_queue', async (p) => {
    console.log(`[Flight] Booking flight for Saga: ${p.sagaId || 'Active'}`);
    return true; 
  });

  await rabbitClient.consumeRpc('flight_refund_queue', async (p) => {
    console.log(`[Flight] Refunding flight for Saga: ${p.sagaId || 'Active'}`);
    return true;
  });

  // 2. Hotel Service
  await rabbitClient.consumeRpc('hotel_queue', async (p) => {
    console.log(`[Hotel] Checking Room ID: ${p.hotelId}`);
    
    if (p.hotelId === 'RESERVED_FULL') {
      // 🔥 THE FIX: Throw an error instead of returning false
      throw new Error('Hotel is fully booked for these dates.');
    }
    return true;
  });

  // 3. Payment Service
  await rabbitClient.consumeRpc('payment_queue', async (p) => {
    const amount = Number(p.amount);
    console.log(`[Payment] Processing $${amount}`);
    
    if (amount > USER_BALANCE) {
      // 🔥 THE FIX: Throw an error so RabbitMQ rejects the promise
      throw new Error(`Insufficient funds. Balance: $${USER_BALANCE}, Requested: $${amount}`);
    }
    return true;
  });

  console.log('\n🚀 All Microservices are online and WAITING for requests...');
}

startMicroservices();