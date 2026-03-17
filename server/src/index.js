const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const tenantsRouter = require('./routes/tenants');
const workOrdersRouter = require('./routes/workOrders');
const maintenanceRouter = require('./routes/maintenance');
const uploadsRouter = require('./routes/uploads');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.set('io', io);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API routes
app.use('/api/tenants', tenantsRouter);
app.use('/api/work-orders', workOrdersRouter);
app.use('/api/maintenance', maintenanceRouter);
app.use('/api/uploads', uploadsRouter);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Serve React app in production
const CLIENT_BUILD = path.join(__dirname, '../../client/dist');
const fs = require('fs');
if (fs.existsSync(CLIENT_BUILD)) {
  app.use(express.static(CLIENT_BUILD));
  app.get('*', (req, res) => res.sendFile(path.join(CLIENT_BUILD, 'index.html')));
}

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('join_order', (orderId) => {
    socket.join(`order_${orderId}`);
    console.log(`Socket ${socket.id} joined order ${orderId}`);
  });

  socket.on('leave_order', (orderId) => {
    socket.leave(`order_${orderId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Tenant Maintenance Server running on http://localhost:${PORT}`);
});
