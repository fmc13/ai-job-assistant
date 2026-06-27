# AI Job Assistant

Aplikacja pomaga analizować oferty pracy na LinkedIn i oceniać, na ile pasują do Twojego profilu zawodowego. Składa się z backendu Node.js (Express) i rozszerzenia Chrome.

## Co robi projekt

1. Rozszerzenie Chrome pobiera dane z otwartej oferty pracy (tytuł, firma, opis itd.).
2. Backend łączy te dane z Twoim profilem z pliku `profile.md`.
3. Model GPT-5.4 (OpenAI) zwraca analizę dopasowania w formacie JSON.

## Wymagania

- Node.js 20 lub nowszy
- Google Chrome
- Klucz API OpenAI

## Konfiguracja backendu

1. Skopiuj plik `.env.example` jako `.env`:

```bash
copy .env.example .env
```

2. Uzupełnij w `.env` swój klucz OpenAI:

```
OPENAI_API_KEY=sk-twoj-klucz
OPENAI_MODEL=gpt-5.4
PORT=3000
```

3. Edytuj plik `profile.md` i wpisz swoje dane zawodowe.

## Uruchomienie lokalne

W katalogu głównym projektu:

```bash
npm install
npm start
```

Serwer uruchomi się na porcie z pliku `.env` (domyślnie 3000).

Sprawdzenie działania:

```bash
curl http://localhost:3000/health
```

Oczekiwana odpowiedź: `{"status":"ok"}`

## Instalacja rozszerzenia Chrome

1. Otwórz Chrome i wejdź na `chrome://extensions/`.
2. Włącz **Tryb deweloperski**.
3. Kliknij **Załaduj rozpakowane**.
4. Wybierz folder `extension` z tego projektu.
5. Upewnij się, że w pliku `extension/config.js` adres backendu to:

```javascript
const BACKEND_URL = 'http://localhost:3000';
```

Jeśli generujesz ikony po raz pierwszy:

```bash
node scripts/generate-icons.js
```

## Użycie

1. Uruchom backend (`npm start`).
2. Otwórz ofertę pracy na LinkedIn.
3. Kliknij ikonę rozszerzenia **AI Job Assistant**.
4. Kliknij **Analizuj ofertę**.
5. Poczekaj na wynik – zobaczysz ocenę dopasowania, rekomendację i sugestie.

## Wdrożenie na Hostinger (Web App Hosting)

1. Wypchnij projekt na GitHub (bez pliku `.env`).
2. W panelu Hostinger dodaj **Node.js Web App** i połącz repozytorium.
3. Ustaw framework: **Express.js**.
4. Plik startowy: `server.js`.
5. W panelu dodaj zmienne środowiskowe:
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (np. `gpt-5.4`)
   - `PORT` (Hostinger zwykle ustawia automatycznie)
6. Po wdrożeniu zaktualizuj rozszerzenie:
   - `extension/config.js` – wpisz URL backendu z Hostinger
   - `extension/manifest.json` – dodaj ten URL w `host_permissions`
7. Załaduj rozszerzenie ponownie w Chrome.

## Struktura projektu

```
ai-job-assistant/
├── server.js           # punkt wejścia serwera
├── profile.md          # Twój profil zawodowy
├── services/llm.js     # komunikacja z OpenAI (jedyny moduł AI)
├── routes/analyze.js   # endpoint POST /analyze-job
├── middleware/cors.js  # obsługa CORS
├── extension/          # rozszerzenie Chrome
│   ├── config.js       # adres backendu
│   ├── content.js      # pobieranie danych ze strony
│   ├── popup.html/js   # interfejs rozszerzenia
│   └── manifest.json
└── samples/linkedin.html  # przykładowa strona LinkedIn (referencja)
```

## Bezpieczeństwo

- Klucz OpenAI jest tylko w pliku `.env` na serwerze.
- Rozszerzenie Chrome nie zawiera klucza API.
- Nie commituj pliku `.env` do repozytorium.

## API

### `GET /health`

Sprawdzenie stanu serwera.

### `POST /analyze-job`

Body (JSON):

```json
{
  "title": "Analityk danych",
  "company": "Przykładowa firma",
  "location": "Warszawa",
  "salary": "8000 PLN",
  "description": "Opis stanowiska...",
  "requirements": "Wymagania...",
  "benefits": "Benefity...",
  "url": "https://www.linkedin.com/jobs/view/123"
}
```

Odpowiedź:

```json
{
  "matchScore": 75,
  "justification": "...",
  "strengths": ["..."],
  "missingSkills": ["..."],
  "cvSuggestions": ["..."],
  "recruiterMessage": "...",
  "coverLetter": "...",
  "decision": "zastanowić się"
}
```

Pole `decision` przyjmuje wartości: `aplikować`, `zastanowić się`, `odpuścić`.
