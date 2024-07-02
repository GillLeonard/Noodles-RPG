const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/noodles-rpg', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB');
});

// Import routes
const characterRoutes = require('./routes/characterRoutes');
const nftRoutes = require('./routes/nftRoutes');
const battleRoutes = require('./routes/battleRoutes');
const tokenRoutes = require('./routes/tokenRoutes');
const socialRoutes = require('./routes/socialRoutes');
const healthRoutes = require('./routes/healthRoutes');

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Noodles RPG API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      characters: '/api/characters',
      nfts: '/api/nfts',
      battles: '/api/battles',
      tokens: '/api/tokens',
      social: '/api/social'
    }
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API Routes
app.use('/api/characters', characterRoutes);
app.use('/api/nfts', nftRoutes);
app.use('/api/battles', battleRoutes);
app.use('/api/tokens', tokenRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/health', healthRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

app.listen(PORT, () => {
  console.log(`Noodles RPG server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
