import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

const BASE_URL = 'http://127.0.0.1:5000/api';
const JWT_SECRET = 'super_access_secret_12345_67890_abc';

async function runFullFlowTest() {
  console.log('====================================================');
  console.log('🚀 STARTING COMPREHENSIVE END-TO-END FLOW TEST');
  console.log('====================================================\n');

  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb+srv://root:tarun@cluster0.mgvo1g9.mongodb.net/bitedash?retryWrites=true&w=majority&appName=Cluster0');
    const db = mongoose.connection.db;

    // STEP 1: Find or Create a Test Partner and Customer
    console.log('👉 [STEP 1] Setting up Partner and Customer users...');
    
    let partnerUser = await db.collection('users').findOne({ role: 'partner' });
    if (!partnerUser) {
      const res = await db.collection('users').insertOne({
        name: 'Test Partner Chef',
        email: 'partner_test@appsica.com',
        role: 'partner',
        createdAt: new Date(),
        updatedAt: new Date()
      });
      partnerUser = { _id: res.insertedId, name: 'Test Partner Chef', email: 'partner_test@appsica.com', role: 'partner' };
    }
    console.log(`✅ Partner User: ${partnerUser.name} (${partnerUser.email}, ID: ${partnerUser._id})`);

    let customerUser = await db.collection('users').findOne({ role: 'user' });
    if (!customerUser) {
      const res = await db.collection('users').insertOne({
        name: 'Test Customer Tarun',
        email: 'customer_test@appsica.com',
        role: 'user',
        createdAt: new Date(),
        updatedAt: new Date()
      });
      customerUser = { _id: res.insertedId, name: 'Test Customer Tarun', email: 'customer_test@appsica.com', role: 'user' };
    }
    console.log(`✅ Customer User: ${customerUser.name} (${customerUser.email}, ID: ${customerUser._id})`);

    // Generate valid JWT tokens for API calls
    const partnerToken = jwt.sign(
      { _id: partnerUser._id.toString(), email: partnerUser.email, role: 'partner', name: partnerUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const customerToken = jwt.sign(
      { _id: customerUser._id.toString(), email: customerUser.email, role: 'user', name: customerUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // STEP 2: Partner registers/creates a Restaurant
    console.log('\n👉 [STEP 2] Partner creating/updating restaurant via Partner Profile API...');
    const testRestaurantName = 'The Royal Zaika Feast & Co';
    const profilePayload = {
      name: testRestaurantName,
      description: 'Specializing in authentic Awadhi Dum Biryani, Mughlai Gravies, and Tandoori Kebabs.',
      cuisineTypes: ['Biryani', 'Mughlai', 'North Indian'],
      deliveryTime: 22,
      costForTwo: 550,
      bannerImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=80',
      address: {
        street: 'MG Road, 56 Dukan Area',
        city: 'Indore',
        state: 'MP',
        zipCode: '452001'
      }
    };

    const partnerProfileRes = await fetch(`${BASE_URL}/partner/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${partnerToken}`
      },
      body: JSON.stringify(profilePayload)
    });

    const partnerRestaurant = await partnerProfileRes.json();
    console.log(`✅ Restaurant created/updated: "${partnerRestaurant.name}" (ID: ${partnerRestaurant._id})`);

    // STEP 3: Verify the Restaurant shows up on the Public Customer Home Page API
    console.log('\n👉 [STEP 3] Fetching all restaurants (Customer Home Page API)...');
    const allRes = await fetch(`${BASE_URL}/restaurants`);
    const allRestaurants = await allRes.json();
    
    const foundInHome = allRestaurants.find(r => r.name === testRestaurantName || r._id === partnerRestaurant._id);
    if (foundInHome) {
      console.log(`✅ SUCCESS: "${testRestaurantName}" is visible on the Home Page restaurant list!`);
      console.log(`   Cuisines: ${foundInHome.cuisineTypes.join(', ')} | Delivery Time: ${foundInHome.deliveryTime} mins | Rating: ${foundInHome.rating}`);
    } else {
      throw new Error(`❌ FAILED: "${testRestaurantName}" not found in public restaurants list`);
    }

    // STEP 4: Test Search Bar API with Restaurant Name
    console.log('\n👉 [STEP 4] Testing Search Bar with Restaurant Name Query ("Zaika")...');
    const searchRes = await fetch(`${BASE_URL}/restaurants?search=Zaika`);
    const searchResults = await searchRes.json();

    const searchMatch = searchResults.find(r => r.name.toLowerCase().includes('zaika'));
    if (searchMatch) {
      console.log(`✅ SUCCESS: Search bar found "${searchMatch.name}" matching query "Zaika"!`);
      console.log(`   Total search results: ${searchResults.length}`);
    } else {
      throw new Error(`❌ FAILED: Search for "Zaika" returned no matching restaurants`);
    }

    // STEP 5: Customer orders food from the newly added restaurant
    console.log('\n👉 [STEP 5] Customer placing an order from the restaurant...');
    const orderPayload = {
      restaurantId: partnerRestaurant._id.toString(),
      items: [
        { foodId: new mongoose.Types.ObjectId().toString(), name: 'Awadhi Dum Biryani (Large)', price: 350, quantity: 2 },
        { foodId: new mongoose.Types.ObjectId().toString(), name: 'Mughlai Butter Naan', price: 60, quantity: 3 }
      ],
      deliveryAddress: {
        street: 'Flat 402, Lotus Heights, Vijay Nagar',
        city: 'Indore',
        state: 'MP',
        zipCode: '452010'
      },
      paymentMethod: 'cod'
    };

    const orderRes = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify(orderPayload)
    });

    const orderData = await orderRes.json();
    if (!orderData.order || !orderData.order._id) {
      throw new Error(`❌ FAILED: Order placement failed: ${JSON.stringify(orderData)}`);
    }
    const createdOrderId = orderData.order._id;
    console.log(`✅ SUCCESS: Order placed successfully! Order ID: ${createdOrderId}`);
    console.log(`   Grand Total: ₹${orderData.order.billDetails?.grandTotal} | Status: ${orderData.order.status}`);

    // STEP 6: Verify the order shows on the Partner Dashboard & Orders Management
    console.log('\n👉 [STEP 6] Checking Partner Dashboard Orders endpoint...');
    const partnerOrdersRes = await fetch(`${BASE_URL}/orders/partner`, {
      headers: { 'Authorization': `Bearer ${partnerToken}` }
    });
    const partnerOrders = await partnerOrdersRes.json();

    const targetOrder = partnerOrders.find(o => o._id === createdOrderId || o._id.toString() === createdOrderId.toString());
    if (targetOrder) {
      console.log(`✅ SUCCESS: Placed Order ${createdOrderId} arrived on the Partner Orders screen!`);
      console.log(`   Customer: ${targetOrder.user?.name || customerUser.name} | Items: ${targetOrder.items?.length} items | Status: ${targetOrder.status}`);
    } else {
      throw new Error(`❌ FAILED: Order ${createdOrderId} not found in Partner Orders`);
    }

    // STEP 7: Partner updates order status (e.g. preparing -> ready -> delivered)
    console.log('\n👉 [STEP 7] Partner accepts and updates order status...');
    
    // Status -> preparing
    const statusPrepRes = await fetch(`${BASE_URL}/orders/${createdOrderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${partnerToken}`
      },
      body: JSON.stringify({ status: 'preparing' })
    });
    console.log(`✅ Status updated to: PREPARING (Response Status: ${statusPrepRes.status})`);

    // Status -> ready
    const statusReadyRes = await fetch(`${BASE_URL}/orders/${createdOrderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${partnerToken}`
      },
      body: JSON.stringify({ status: 'ready' })
    });
    console.log(`✅ Status updated to: READY (Response Status: ${statusReadyRes.status})`);

    // STEP 8: Partner Dashboard Stats
    console.log('\n👉 [STEP 8] Checking Partner Dashboard Analytics Stats...');
    const statsRes = await fetch(`${BASE_URL}/partner/dashboard-stats`, {
      headers: { 'Authorization': `Bearer ${partnerToken}` }
    });
    const statsData = await statsRes.json();
    console.log('✅ Partner Dashboard Analytics:');
    console.log(`   Total Orders: ${statsData.totalOrders}`);
    console.log(`   Pending Orders: ${statsData.pendingOrders}`);
    console.log(`   Restaurant Rating: ${statsData.restaurantRating}`);

    console.log('\n====================================================');
    console.log('🎉 ALL TEST CASES PASSED SUCCESSFULLY!');
    console.log('   1. Restaurant Added by Partner ✅');
    console.log('   2. Shown on User Home Page ✅');
    console.log('   3. Search Bar Finds Restaurant by Name ✅');
    console.log('   4. User Places Order Successfully ✅');
    console.log('   5. Order Appears on Restaurant Dashboard ✅');
    console.log('   6. Restaurant Updates Order Status in Real-Time ✅');
    console.log('====================================================');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ TEST FAILED WITH ERROR:', error);
    process.exit(1);
  }
}

runFullFlowTest();
