export const socketHandler = (io) => {
  io.on('connection', (socket) => {
    // Join specific order room for live tracking
    socket.on('joinOrder', (orderId) => {
      if (!orderId) return;
      socket.join(`order_${orderId}`);
      console.log(`Socket ${socket.id} joined order room: order_${orderId}`);
    });

    // Leave order room
    socket.on('leaveOrder', (orderId) => {
      if (!orderId) return;
      socket.leave(`order_${orderId}`);
      console.log(`Socket ${socket.id} left order room: order_${orderId}`);
    });

    // Delivery drivers room
    socket.on('joinDeliveryPool', () => {
      socket.join('delivery_partners');
      console.log(`Socket ${socket.id} joined delivery_partners pool`);
    });

    // Restaurant / Partner room
    socket.on('joinRestaurant', (restaurantId) => {
      if (restaurantId) {
        socket.join(`restaurant_${restaurantId}`);
        console.log(`Socket ${socket.id} joined restaurant room: restaurant_${restaurantId}`);
      }
    });

    socket.on('joinPartner', (partnerId) => {
      if (partnerId) {
        socket.join(`partner_${partnerId}`);
        console.log(`Socket ${socket.id} joined partner room: partner_${partnerId}`);
      }
    });

    // Group Cart Room
    socket.on('joinGroupCart', (groupCode) => {
      if (!groupCode) return;
      socket.join(`group_${groupCode}`);
      console.log(`Socket ${socket.id} joined group room: group_${groupCode}`);
    });

    // Broadcast GPS location update from delivery partner
    socket.on('updateLocation', (payload) => {
      const { orderId, coordinates } = payload || {};
      if (orderId && coordinates) {
        socket.to(`order_${orderId}`).emit('coordinatesUpdated', {
          orderId,
          coordinates
        });
      }
    });

    socket.on('disconnect', () => {
      // Disconnected cleanly
    });
  });
};

export default socketHandler;
