require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const authRoutes = require('./routes/auth');
const sosRoutes = require('./routes/sos');
const rescueRoutes = require('./routes/rescue');

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/sos', sosRoutes);
app.use('/api/rescue', rescueRoutes);

// Database connection
const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ email: 'admin@gov.in' });
    if (!adminExists) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      const adminUser = new User({
        name: 'Government Admin',
        email: 'admin@gov.in',
        password: hashedPassword,
        role: 'Admin'
      });
      await adminUser.save();
      console.log('Default Government Admin account seeded successfully (admin@gov.in / admin123)');
    }
  } catch (err) {
    console.error('Error seeding admin account:', err);
  }
};

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lifesignal')
  .then(() => {
    console.log('MongoDB Connected');
    seedAdmin();
  })
  .catch(err => console.error(err));


io.on('connection', (socket) => {
  console.log('A client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
