// socket/socketHandler.js
// Real-time: admin dashboard, order notifications, product alerts

const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ── Room joining ──────────────────────────────────
    // Frontend calls these after login

    socket.on('join-admin', () => {
      socket.join('admin-room');
      console.log(`🛡️  Admin joined admin-room [${socket.id}]`);
    });

    socket.on('join-customer', ({ userId }) => {
      socket.join('customers-room');
      socket.join(`customer-${userId}`);
      console.log(`👤 Customer ${userId} joined their room`);
    });

    socket.on('join-gardener', ({ userId }) => {
      socket.join(`gardener-${userId}`);
      console.log(`🌱 Gardener ${userId} joined their room`);
    });

    // ── Ping / keep-alive ─────────────────────────────
    socket.on('ping', () => socket.emit('pong'));

    // ── Disconnect ────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = { initSocket };
