const express = require('express');
const fs = require('fs');
const path = require('path');
const { analyzeJob } = require('../services/llm');

const router = express.Router();
const profilePath = path.join(__dirname, '..', 'profile.md');

function readProfile() {
  if (!fs.existsSync(profilePath)) {
    throw new Error('Brak pliku profile.md – uzupełnij profil kandydata');
  }
  return fs.readFileSync(profilePath, 'utf8');
}

function validateJobData(body) {
  if (!body || typeof body !== 'object') {
    return 'Nieprawidłowe dane wejściowe';
  }

  const title = body.title?.trim();
  const description = body.description?.trim();
  const url = body.url?.trim();

  if (!url) {
    return 'Pole url jest wymagane';
  }

  if (!title && !description) {
    return 'Wymagany jest tytuł lub opis oferty';
  }

  return null;
}

router.post('/', async (req, res) => {
  const validationError = validateJobData(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  try {
    const profileText = readProfile();
    const jobData = {
      title: req.body.title?.trim() || '',
      company: req.body.company?.trim() || '',
      location: req.body.location?.trim() || '',
      salary: req.body.salary?.trim() || '',
      description: req.body.description?.trim() || '',
      requirements: req.body.requirements?.trim() || '',
      benefits: req.body.benefits?.trim() || '',
      url: req.body.url.trim(),
    };

    const analysis = await analyzeJob(profileText, jobData);
    return res.json(analysis);
  } catch (error) {
    console.error('Błąd analizy oferty:', error.message);
    const status = error.message.includes('OPENAI_API_KEY') ? 500 : 502;
    return res.status(status).json({
      error: error.message || 'Nie udało się przeanalizować oferty',
    });
  }
});

module.exports = router;
