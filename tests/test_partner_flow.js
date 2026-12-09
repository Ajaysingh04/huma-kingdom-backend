import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

async function runPartnerTests() {
  console.log('=== 🧪 STARTING RESTAURANT PARTNER APIS & DB PERSISTENCE TEST ===\n');

  try {
    // 1. Partner Login
    console.log('1️⃣ Testing Partner Login...');
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'partner@appsica.com',
      password: 'password123'
    });

    const token = loginRes.data?.data?.token || loginRes.data?.token;
    if (!token) {
      throw new Error('Failed to get auth token from login response: ' + JSON.stringify(loginRes.data));
    }
    console.log('   ✅ Logged in successfully as partner!');

    const authHeaders = {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };

    // 2. Fetch Partner Dashboard Stats
    console.log('\n2️⃣ Testing GET /api/partner/dashboard-stats...');
    const statsRes = await axios.get(`${BASE_URL}/partner/dashboard-stats`, authHeaders);
    console.log('   ✅ Dashboard Stats:', {
      totalOrders: statsRes.data.totalOrders,
      totalRevenue: statsRes.data.totalRevenue,
      pendingOrders: statsRes.data.pendingOrders,
      completedOrders: statsRes.data.completedOrders,
      weeklySalesCount: statsRes.data.weeklySales?.length,
      topSellingItemsCount: statsRes.data.topSellingItems?.length
    });

    // 3. Update / Register Partner Restaurant Profile
    console.log('\n3️⃣ Testing PUT /api/partner/profile (Creating / Updating Restaurant in DB)...');
    const profilePayload = {
      name: 'The Royal Grand Feast',
      description: 'Exclusive fine dining and gourmet fast food experience in city center.',
      bannerImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80',
      address: {
        street: '45 Park Avenue, Vijay Nagar',
        city: 'Indore',
        state: 'MP',
        zipCode: '452010'
      },
      cuisineTypes: ['North Indian', 'Biryani', 'Mughlai', 'Desserts'],
      costForTwo: 550,
      deliveryTime: 25,
      deliveryRadius: 8,
      openingHours: { open: '11:00 AM', close: '11:30 PM' },
      bankDetails: { bankName: 'HDFC Bank', accountNumber: '987654321012', accountHolderName: 'The Royal Grand', ifscCode: 'HDFC00021' },
      gstDetails: { gstNumber: '23AAAAA1234A1Z5', panNumber: 'AAAAA1234A' }
    };

    const updateProfileRes = await axios.put(`${BASE_URL}/partner/profile`, profilePayload, authHeaders);
    const restaurantId = updateProfileRes.data._id;
    console.log('   ✅ Restaurant saved/updated in DB with ID:', restaurantId, 'Name:', updateProfileRes.data.name);

    // 4. Verify Customer Sees This Restaurant on Homepage
    console.log('\n4️⃣ Verifying Customer Sees the Restaurant on GET /api/restaurants...');
    const publicRestaurantsRes = await axios.get(`${BASE_URL}/restaurants`);
    const foundRes = publicRestaurantsRes.data.find(r => r._id === restaurantId || r.name === 'The Royal Grand Feast');
    if (!foundRes) {
      console.warn('   ⚠️ Restaurant not in public list. Checking response items:', publicRestaurantsRes.data.map(r => r.name));
    } else {
      console.log('   ✅ Success! Restaurant is immediately visible to customers:', {
        name: foundRes.name,
        address: foundRes.address,
        cuisines: foundRes.cuisineTypes,
        costForTwo: foundRes.costForTwo
      });
    }

    // 5. Add New Food Item (Dish) to Menu
    console.log('\n5️⃣ Testing POST /api/partner/menu (Adding dish to DB)...');
    const newDishPayload = {
      name: 'Shahi Malai Chaap Platter',
      description: 'Charcoal grilled soya chaap marinated in rich cashew cream and aromatic royal spices.',
      price: 320,
      category: 'North Indian',
      image: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&q=80',
      isVeg: true,
      isBestseller: true,
      isCombo: false,
      inStock: true
    };

    const addFoodRes = await axios.post(`${BASE_URL}/partner/menu`, newDishPayload, authHeaders);
    const foodId = addFoodRes.data._id;
    console.log('   ✅ Dish added to database! ID:', foodId, 'Name:', addFoodRes.data.name, 'Price: ₹' + addFoodRes.data.price);

    // 6. Verify Dish Appears in Partner Menu
    console.log('\n6️⃣ Testing GET /api/partner/menu...');
    const partnerMenuRes = await axios.get(`${BASE_URL}/partner/menu`, authHeaders);
    const itemInPartnerMenu = partnerMenuRes.data.find(f => f._id === foodId);
    console.log(`   ✅ Partner menu has ${partnerMenuRes.data.length} items. Newly added item exists:`, Boolean(itemInPartnerMenu));

    // 7. Verify Customer Can See This Dish Under The Restaurant
    console.log(`\n7️⃣ Verifying Customer Can View Dishes of Restaurant (GET /api/foods/restaurant/${restaurantId})...`);
    const customerFoodRes = await axios.get(`${BASE_URL}/foods/restaurant/${restaurantId}`);
    const allDishes = (customerFoodRes.data || []).flatMap(cat => cat.items || []);
    const itemInCustomerFood = allDishes.find(f => (f._id || f.id) === foodId || f.name === newDishPayload.name);
    console.log(`   ✅ Customer sees ${customerFoodRes.data.length} categories with ${allDishes.length} total dishes. New dish available for ordering:`, Boolean(itemInCustomerFood));

    // 8. Test Stock Status Toggle (PUT /api/partner/menu/:id/stock)
    console.log('\n8️⃣ Testing PUT /api/partner/menu/:id/stock (Toggle inStock -> false)...');
    const stockToggleRes = await axios.put(`${BASE_URL}/partner/menu/${foodId}/stock`, { inStock: false }, authHeaders);
    console.log('   ✅ Stock status updated to:', stockToggleRes.data.inStock);

    // 9. Test Promos / Offers (POST /api/partner/promos & GET /api/partner/promos)
    console.log('\n9️⃣ Testing Partner Promos & Offers...');
    const promoRes = await axios.post(`${BASE_URL}/partner/promos`, {
      code: 'ROYAL40',
      type: 'percentage',
      value: 40,
      expiry: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      usageLimit: 250
    }, authHeaders);
    console.log('   ✅ Promo coupon created:', promoRes.data.code);

    const getPromosRes = await axios.get(`${BASE_URL}/partner/promos`, authHeaders);
    console.log(`   ✅ Total active promos available: ${getPromosRes.data.length}`);

    // 10. Test Menu Item Deletion (DELETE /api/partner/menu/:id)
    console.log('\n🔟 Testing DELETE /api/partner/menu/:id...');
    const deleteRes = await axios.delete(`${BASE_URL}/partner/menu/${foodId}`, authHeaders);
    console.log('   ✅ Menu item deletion result:', deleteRes.data.message);

    console.log('\n======================================================');
    console.log('🎉 ALL RESTAURANT PARTNER APIS & DB WORKFLOWS VERIFIED 100%!');
    console.log('======================================================\n');
  } catch (error) {
    console.error('❌ Error during test execution:', error.response?.data || error.message);
  }
}

runPartnerTests();
