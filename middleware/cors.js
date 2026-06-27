const cors = require('cors');

const corsMiddleware = cors({
  origin: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
});

module.exports = corsMiddleware;
