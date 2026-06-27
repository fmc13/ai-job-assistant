(function () {
  if (window.__aiJobAssistantInitialized) {
    return;
  }
  window.__aiJobAssistantInitialized = true;

  const MAX_TEXT_LENGTH = 30000;

  function trimText(value) {
    if (!value) return '';
    return String(value).replace(/\s+/g, ' ').trim();
  }

  function truncate(value, maxLength) {
    const text = trimText(value);
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '…';
  }

  function queryText(selectors) {
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = trimText(element.textContent);
        if (text) return text;
      }
    }
    return '';
  }

  function queryAllText(selectors) {
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length) {
        const text = trimText(Array.from(elements).map((el) => el.textContent).join('\n'));
        if (text) return text;
      }
    }
    return '';
  }

  function getTitleFromDocumentTitle() {
    const title = document.title || '';
    const parts = title.split('|').map((part) => part.trim());
    if (parts.length >= 2 && /linkedin/i.test(parts[parts.length - 1])) {
      return parts.slice(0, -1).join(' | ').trim();
    }
    return title.trim();
  }

  function getTitle() {
    const fromSelectors = queryText([
      '[data-testid*="job-title"]',
      '.job-details-jobs-unified-top-card__job-title h1',
      '.jobs-unified-top-card__job-title h1',
      'main h1',
      'h1',
    ]);
    return fromSelectors || getTitleFromDocumentTitle();
  }

  function getCompany() {
    const fromLink = queryText([
      '[data-testid*="company-name"]',
      '[data-testid*="topcard-org-name"]',
      '.job-details-jobs-unified-top-card__company-name a',
      '.jobs-unified-top-card__company-name a',
      'main a[href*="/company/"]',
      'a[href*="/company/"]',
    ]);
    if (fromLink) return fromLink;

    const companyLink = document.querySelector('a[href*="/company/"]');
    return companyLink ? trimText(companyLink.textContent) : '';
  }

  function getLocation() {
    return queryText([
      '[data-testid*="location"]',
      '[data-testid*="job-location"]',
      '.job-details-jobs-unified-top-card__bullet',
      '.jobs-unified-top-card__bullet',
      '.jobs-unified-top-card__workplace-type',
    ]);
  }

  function getSalary() {
    const fromSelectors = queryText([
      '[data-testid*="salary"]',
      '[data-testid*="compensation"]',
    ]);
    if (fromSelectors) return fromSelectors;

    const bodyText = document.body?.innerText || '';
    const salaryMatch = bodyText.match(
      /(?:wynagrodzen(?:ie|a)|salary|płaca|stawka)[:\s]*([^\n]{3,80})/i
    );
    if (salaryMatch) return trimText(salaryMatch[1]);

    const plnMatch = bodyText.match(/\d[\d\s.,]*\s*(?:PLN|zł)\b[^\n]{0,40}/i);
    return plnMatch ? trimText(plnMatch[0]) : '';
  }

  function getDescription() {
    return queryText([
      '[data-testid*="job-details"]',
      '[data-testid*="description"]',
      '.jobs-description__content',
      '.jobs-description-content__text',
      '.jobs-box__html-content',
      '#job-details',
      'article',
    ]);
  }

  function findSectionByHeading(keywords) {
    const headings = document.querySelectorAll('h2, h3, h4, strong, b');
    for (const heading of headings) {
      const headingText = trimText(heading.textContent).toLowerCase();
      if (!keywords.some((keyword) => headingText.includes(keyword))) {
        continue;
      }

      const parts = [];
      let sibling = heading.nextElementSibling;
      while (sibling && !['H1', 'H2', 'H3'].includes(sibling.tagName)) {
        const text = trimText(sibling.textContent);
        if (text) parts.push(text);
        sibling = sibling.nextElementSibling;
      }

      if (parts.length) {
        return parts.join('\n');
      }

      const parent = heading.parentElement;
      if (parent) {
        const text = trimText(parent.textContent.replace(heading.textContent, ''));
        if (text) return text;
      }
    }
    return '';
  }

  function getRequirements() {
    const fromSection = findSectionByHeading([
      'wymagania',
      'qualifications',
      'requirements',
      'your profile',
      'profil kandydata',
      'oczekujemy',
    ]);
    if (fromSection) return fromSection;

    return queryAllText([
      '[data-testid*="requirements"]',
      '[data-testid*="qualifications"]',
    ]);
  }

  function getBenefits() {
    const fromSection = findSectionByHeading([
      'benefity',
      'benefits',
      'oferujemy',
      'what we offer',
      'co oferujemy',
    ]);
    if (fromSection) return fromSection;

    return queryAllText([
      '[data-testid*="benefits"]',
    ]);
  }

  function scrapeJob() {
    let description = getDescription();
    const requirements = getRequirements();
    const benefits = getBenefits();
    const title = getTitle();
    const company = getCompany();

    const missingCoreFields = !description || (!title && !company);
    if (missingCoreFields) {
      description = truncate(document.body?.innerText || '', MAX_TEXT_LENGTH);
    } else {
      description = truncate(description, MAX_TEXT_LENGTH);
    }

    return {
      title,
      company,
      location: getLocation(),
      salary: getSalary(),
      description,
      requirements: truncate(requirements, MAX_TEXT_LENGTH),
      benefits: truncate(benefits, MAX_TEXT_LENGTH),
      url: window.location.href,
    };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'scrapeJob') {
      try {
        sendResponse({ success: true, data: scrapeJob() });
      } catch (error) {
        sendResponse({ success: false, error: error.message || 'Błąd scrapowania strony' });
      }
    }
    return true;
  });
})();
