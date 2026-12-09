import http from 'http';
import app from './server.js';
import mongoose from 'mongoose';

const PORT = 5099;

async function runApiTests() {
  console.log('Starting live test server on port ' + PORT + '...');
  
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Live test server listening on http://127.0.0.1:${PORT}\n`);

  const BASE_URL = `http://127.0.0.1:${PORT}`;
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✔ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ [FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  let userToken = '';
  let adminToken = '';
  let partnerToken = '';
  let deliveryToken = '';
  let restaurantId = '';
  let foodId = '';
  let orderId = '';
  let groupCode = '';
  let reviewId = '';

  console.log('--- 1. TESTING AUTH APIS ---');

  await test('POST /api/auth/login (Customer Login)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@appsica.com', password: 'password123' })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.token) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
    userToken = data.token;
  });

  await test('POST /api/auth/login (Admin Login)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@appsica.com', password: 'password123' })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.token) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
    adminToken = data.token;
  });

  await test('POST /api/auth/login (Partner Login)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'partner@appsica.com', password: 'password123' })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.token) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
    partnerToken = data.token;
  });

  await test('POST /api/auth/login (Delivery Login)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'delivery@appsica.com', password: 'password123' })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.token) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
    deliveryToken = data.token;
  });

  await test('POST /api/auth/clerk-sync', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/clerk-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clerkId: 'user_clerk_test_123',
        email: 'clerkuser@appsica.com',
        name: 'Clerk User',
        role: 'user'
      })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.token) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
  });

  console.log('\n--- 2. TESTING RESTAURANT & FOOD APIS ---');

  await test('GET /api/settings', async () => {
    const res = await fetch(`${BASE_URL}/api/settings`);
    const data = await res.json();
    if (res.status !== 200 || !data.siteTitle) throw new Error(`Failed to fetch settings`);
  });

  await test('GET /api/restaurants', async () => {
    const res = await fetch(`${BASE_URL}/api/restaurants`);
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data) || data.length === 0) throw new Error(`Failed to fetch restaurants`);
    restaurantId = data[0]._id;
  });

  await test('GET /api/restaurants/:id', async () => {
    const res = await fetch(`${BASE_URL}/api/restaurants/${restaurantId}`);
    const data = await res.json();
    if (res.status !== 200 || data._id !== restaurantId) throw new Error(`Failed to fetch restaurant by ID`);
  });

  await test('GET /api/restaurants/:id/menu', async () => {
    const res = await fetch(`${BASE_URL}/api/restaurants/${restaurantId}/menu`);
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data) || data.length === 0) throw new Error(`Failed to fetch restaurant menu`);
    if (data[0].items && data[0].items.length > 0) {
      foodId = data[0].items[0].id;
    }
  });

  await test('GET /api/foods/categories', async () => {
    const res = await fetch(`${BASE_URL}/api/foods/categories`);
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data) || data.length === 0) throw new Error(`Failed to fetch categories`);
  });

  await test('GET /api/foods', async () => {
    const res = await fetch(`${BASE_URL}/api/foods`);
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data) || data.length === 0) throw new Error(`Failed to fetch foods`);
  });

  console.log('\n--- 3. TESTING COUPON & ORDER APIS ---');

  await test('GET /api/coupons', async () => {
    const res = await fetch(`${BASE_URL}/api/coupons`);
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data) || data.length === 0) throw new Error(`Failed to fetch coupons`);
  });

  await test('POST /api/coupons/validate', async () => {
    const res = await fetch(`${BASE_URL}/api/coupons/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({ code: 'WELCOME50', subtotal: 500 })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.discountAmount) throw new Error(`Coupon validation failed`);
  });

  await test('POST /api/orders/razorpay-intent', async () => {
    const res = await fetch(`${BASE_URL}/api/orders/razorpay-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({
        restaurantId,
        items: [{ foodId, quantity: 2, price: 299 }],
        paymentMethod: 'upi',
        couponCode: 'WELCOME50'
      })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.grandTotal) throw new Error(`Payment intent calculation failed`);
  });

  await test('POST /api/orders (Create Order)', async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({
        restaurantId,
        items: [{ foodId, quantity: 1, price: 299 }],
        deliveryAddress: { street: '12 MG Road', city: 'Indore', state: 'MP', zipCode: '452001' },
        paymentMethod: 'cod'
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.order) throw new Error(`Order placement failed: ${JSON.stringify(data)}`);
    orderId = data.order._id;
  });

  await test('GET /api/orders/myorders', async () => {
    const res = await fetch(`${BASE_URL}/api/orders/myorders`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data)) throw new Error(`Failed to fetch my orders`);
  });

  await test('GET /api/orders/:id', async () => {
    const res = await fetch(`${BASE_URL}/api/orders/${orderId}`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || data._id !== orderId) throw new Error(`Failed to fetch order by ID`);
  });

  console.log('\n--- 4. TESTING USER & PROFILE APIS ---');

  await test('GET /api/users/profile', async () => {
    const res = await fetch(`${BASE_URL}/api/users/profile`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !data.email) throw new Error(`Failed to fetch user profile`);
  });

  await test('PUT /api/users/profile', async () => {
    const res = await fetch(`${BASE_URL}/api/users/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({ phone: '+91 9998887776' })
    });
    const data = await res.json();
    if (res.status !== 200 || data.phone !== '+91 9998887776') throw new Error(`Failed to update profile`);
  });

  console.log('\n--- 5. TESTING ADVANCED APIS (AI, Group, Rewards, Social) ---');

  await test('GET /api/advanced/ai/recommendations', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/ai/recommendations`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !data.success) throw new Error(`AI recommendations failed`);
  });

  await test('GET /api/advanced/ai/surprise', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/ai/surprise`);
    const data = await res.json();
    if (res.status !== 200 || !data.success) throw new Error(`Surprise food picker failed`);
  });

  await test('POST /api/advanced/ai/chatbot', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/ai/chatbot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({ message: 'Suggest some pizza options please' })
    });
    const data = await res.json();
    if (res.status !== 200 || !data.reply) throw new Error(`Chatbot failed`);
  });

  await test('POST /api/advanced/group/create', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/group/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({ restaurantId })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.code) throw new Error(`Group create failed`);
    groupCode = data.code;
  });

  await test('GET /api/advanced/group/split/:code', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/group/split/${groupCode}`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !data.billDetails) throw new Error(`Group split bill failed`);
  });

  await test('GET /api/advanced/rewards/info', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/rewards/info`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !data.loyalty) throw new Error(`Rewards info failed`);
  });

  await test('POST /api/advanced/rewards/spin', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/rewards/spin`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 400) throw new Error(`Rewards spin failed`);
  });

  await test('GET /api/advanced/social/feed', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/social/feed`);
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data.data)) throw new Error(`Social feed failed`);
    if (data.data.length > 0) reviewId = data.data[0]._id;
  });

  await test('POST /api/advanced/social/like', async () => {
    if (!reviewId) return;
    const res = await fetch(`${BASE_URL}/api/advanced/social/like`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({ reviewId })
    });
    const data = await res.json();
    if (res.status !== 200) throw new Error(`Social like failed`);
  });

  await test('POST /api/advanced/subscription/subscribe', async () => {
    const res = await fetch(`${BASE_URL}/api/advanced/subscription/subscribe`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !data.success) throw new Error(`Pro subscription failed`);
  });

  console.log('\n--- 6. TESTING PARTNER & DELIVERY APIS ---');

  await test('GET /api/partner/dashboard-stats', async () => {
    const res = await fetch(`${BASE_URL}/api/partner/dashboard-stats`, {
      headers: { 'Authorization': `Bearer ${partnerToken}` }
    });
    const data = await res.json();
    if (res.status !== 200) throw new Error(`Partner stats failed`);
  });

  await test('GET /api/partner/orders', async () => {
    const res = await fetch(`${BASE_URL}/api/partner/orders`, {
      headers: { 'Authorization': `Bearer ${partnerToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data)) throw new Error(`Partner orders failed`);
  });

  await test('GET /api/partner/menu', async () => {
    const res = await fetch(`${BASE_URL}/api/partner/menu`, {
      headers: { 'Authorization': `Bearer ${partnerToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data)) throw new Error(`Partner menu failed`);
  });

  await test('GET /api/partner/staff', async () => {
    const res = await fetch(`${BASE_URL}/api/partner/staff`, {
      headers: { 'Authorization': `Bearer ${partnerToken}` }
    });
    const data = await res.json();
    if (res.status !== 200) throw new Error(`Partner staff failed`);
  });

  await test('GET /api/orders/delivery/assigned', async () => {
    const res = await fetch(`${BASE_URL}/api/orders/delivery/assigned`, {
      headers: { 'Authorization': `Bearer ${deliveryToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data)) throw new Error(`Delivery assigned orders failed`);
  });

  await test('POST /api/withdrawals', async () => {
    const res = await fetch(`${BASE_URL}/api/withdrawals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${deliveryToken}`
      },
      body: JSON.stringify({
        amount: 500,
        bankName: 'HDFC Bank',
        accountHolderName: 'Vikas Rider',
        accountNumber: '50100234567890',
        ifscCode: 'HDFC0001234'
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.amount) throw new Error(`Withdrawal request failed`);
  });

  console.log('\n--- 7. TESTING ADMIN APIS ---');

  await test('GET /api/admin/users', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data)) throw new Error(`Admin users failed`);
  });

  await test('GET /api/orders/admin/all', async () => {
    const res = await fetch(`${BASE_URL}/api/orders/admin/all`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data)) throw new Error(`Admin all orders failed`);
  });

  await test('GET /api/withdrawals', async () => {
    const res = await fetch(`${BASE_URL}/api/withdrawals`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data)) throw new Error(`Admin withdrawals failed`);
  });

  console.log('\n=========================================');
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('=========================================');

  server.close(() => {
    console.log('Test server closed.');
    process.exit(failed > 0 ? 1 : 0);
  });
}

runApiTests().catch(err => {
  console.error('Fatal Test Runner Error:', err);
  process.exit(1);
});
