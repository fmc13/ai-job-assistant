require('dotenv').config();

const express = require('express');
const corsMiddleware = require('./middleware/cors');
const analyzeRouter = require('./routes/analyze');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(corsMiddleware);
app.use(express.json({ limit: '500kb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/analyze-job', analyzeRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Nie znaleziono endpointu' });
});

app.listen(PORT, () => {
  console.log(`AI Job Assistant działa na porcie ${PORT}`);
});
