const analyzeBtn = document.getElementById('analyzeBtn');
const statusEl = document.getElementById('status');
const jobPreview = document.getElementById('jobPreview');
const jobTitle = document.getElementById('jobTitle');
const jobCompany = document.getElementById('jobCompany');
const results = document.getElementById('results');

function setStatus(message, isError) {
  statusEl.textContent = message;
  statusEl.classList.remove('hidden', 'error');
  if (isError) {
    statusEl.classList.add('error');
  }
}

function hideStatus() {
  statusEl.classList.add('hidden');
  statusEl.classList.remove('error');
}

function renderList(elementId, items) {
  const list = document.getElementById(elementId);
  list.innerHTML = '';
  if (!items || !items.length) {
    const li = document.createElement('li');
    li.textContent = 'Brak danych';
    list.appendChild(li);
    return;
  }
  for (const item of items) {
    const li = document.createElement('li');
    li.textContent = item;
    list.appendChild(li);
  }
}

function renderResults(analysis) {
  document.getElementById('matchScore').textContent = analysis.matchScore;
  document.getElementById('decision').textContent = analysis.decision;
  document.getElementById('justification').textContent = analysis.justification;
  document.getElementById('recruiterMessage').textContent = analysis.recruiterMessage;
  document.getElementById('coverLetter').textContent = analysis.coverLetter;

  renderList('strengths', analysis.strengths);
  renderList('missingSkills', analysis.missingSkills);
  renderList('cvSuggestions', analysis.cvSuggestions);

  results.classList.remove('hidden');
}

async function scrapeFromTab(tabId) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, { action: 'scrapeJob' });
    if (response?.success) {
      return response.data;
    }
  } catch {
    // Content script may not be loaded yet – inject and retry.
  }

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js'],
  });

  const response = await chrome.tabs.sendMessage(tabId, { action: 'scrapeJob' });
  if (!response?.success) {
    throw new Error(response?.error || 'Nie udało się pobrać danych ze strony');
  }
  return response.data;
}

async function analyzeJob() {
  analyzeBtn.disabled = true;
  results.classList.add('hidden');
  jobPreview.classList.add('hidden');
  setStatus('Pobieranie danych ze strony…');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      throw new Error('Nie znaleziono aktywnej karty');
    }

    const jobData = await scrapeFromTab(tab.id);

    jobTitle.textContent = jobData.title || 'Brak tytułu';
    jobCompany.textContent = [jobData.company, jobData.location].filter(Boolean).join(' · ') || jobData.url;
    jobPreview.classList.remove('hidden');

    setStatus('Analizowanie oferty przez AI…');

    const apiResponse = await fetch(`${BACKEND_URL}/analyze-job`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobData),
    });

    const data = await apiResponse.json();
    if (!apiResponse.ok) {
      throw new Error(data.error || 'Błąd serwera podczas analizy');
    }

    hideStatus();
    renderResults(data);
  } catch (error) {
    setStatus(error.message || 'Wystąpił nieoczekiwany błąd', true);
  } finally {
    analyzeBtn.disabled = false;
  }
}

analyzeBtn.addEventListener('click', analyzeJob);
