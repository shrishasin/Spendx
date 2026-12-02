import Tesseract from 'tesseract.js';
import { toLocalDateKey } from './finance.js';

export function parseReceiptText(rawText = '', fileName = '', categories = []) {
  const lines = String(rawText)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Merchant Name: first meaningful text line without mostly numbers
  let merchant = lines.find((l) => l.length >= 3 && !/^[\d\s\-/:.,$₹€£]+$/.test(l)) || '';
  if (!merchant && fileName) {
    merchant = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
  }
  merchant = merchant.slice(0, 48) || 'Scanned Merchant';

  // 2. Date extraction
  let date = toLocalDateKey(new Date());
  const fullText = lines.join('\n');
  const isoMatch = fullText.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  const dmyMatch = fullText.match(/\b(\d{1,2})[-/](\d{1,2})[-/](20\d{2}|\d{2})\b/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  } else if (dmyMatch) {
    let [, a, b, y] = dmyMatch;
    if (y.length === 2) y = `20${y}`;
    const numA = Number(a);
    const numB = Number(b);
    const month = numB > 12 ? numA : numA > 12 ? numB : numB;
    const day = numB > 12 ? numB : numA;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      date = `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  // 3. Total & Tax extraction
  let total = 0;
  let tax = 0;
  const amountRegex = /(?:₹|\$|€|£|INR|USD|EUR)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+(?:\.\d{1,2})?)/g;
  const parseNums = (str) => {
    const nums = [];
    let m;
    while ((m = amountRegex.exec(str)) !== null) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0 && val < 10000000) nums.push(val);
    }
    return nums;
  };

  for (const line of lines) {
    const low = line.toLowerCase();
    if (/\b(total|grand total|amount due|net payable|balance due|amount paid)\b/.test(low) && !low.includes('subtotal')) {
      const nums = parseNums(line);
      if (nums.length > 0) total = Math.max(total, nums[nums.length - 1]);
    }
    if (/\b(tax|gst|vat|cgst|sgst|igst)\b/.test(low)) {
      const nums = parseNums(line);
      if (nums.length > 0) tax += nums[nums.length - 1];
    }
  }

  if (total === 0) {
    const allNums = parseNums(fullText);
    if (allNums.length > 0) total = Math.max(...allNums);
  }

  // 4. Line items extraction
  const items = [];
  for (const line of lines) {
    const low = line.toLowerCase();
    if (/(total|subtotal|tax|gst|vat|change|cash|card|visa|mastercard|upi|date|time|invoice|receipt)/.test(low)) {
      continue;
    }
    const itemMatch = line.match(/^([A-Za-z][A-Za-z0-9\s&'/-]{2,32}?)\s+(?:₹|\$|€|£)?(\d+(?:,\d{3})*(?:\.\d{2}))$/);
    if (itemMatch) {
      items.push({
        name: itemMatch[1].trim(),
        price: Number(itemMatch[2].replace(/,/g, '')),
      });
    }
  }

  // 5. Category Suggestion
  const haystack = `${merchant} ${fullText}`.toLowerCase();
  const pickCat = (keyword) =>
    categories.find((c) => c.name.toLowerCase().includes(keyword))?.id || categories[0]?.id || 'cat-other';

  let categoryId = categories.find((c) => c.id === 'cat-other')?.id || categories[0]?.id || 'cat-other';
  if (/(coffee|cafe|starbucks|restaurant|dining|food|pizza|burger|grocery|whole foods|swiggy|zomato|mart|bakery)/.test(haystack)) {
    categoryId = pickCat('food');
  } else if (/(uber|lyft|ola|taxi|metro|fuel|shell|petrol|parking|transit|airline|flight)/.test(haystack)) {
    categoryId = pickCat('transport');
  } else if (/(pharmacy|clinic|hospital|dental|gym|equinox|apollo|med|health)/.test(haystack)) {
    categoryId = pickCat('health');
  } else if (/(amazon|apple|nike|zara|mall|store|electronics|sony|shopping)/.test(haystack)) {
    categoryId = pickCat('shopping');
  } else if (/(electric|water|internet|fiber|coned|bill|utility|airtel|jio)/.test(haystack)) {
    categoryId = pickCat('bill');
  } else if (/(hotel|airbnb|booking|resort|travel)/.test(haystack)) {
    categoryId = pickCat('travel');
  } else if (/(netflix|spotify|cinema|imax|movie|ticket)/.test(haystack)) {
    categoryId = pickCat('entertainment');
  }

  return {
    merchant,
    date,
    total: Number(total.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    items: items.slice(0, 12),
    categoryId,
  };
}

async function extractTextFromPdfFile(file) {
  const buffer = await file.arrayBuffer();
  const raw = new TextDecoder('latin1').decode(buffer);
  // Extract readable literal text strings inside PDF content streams
  const matches = raw.match(/\(([^()]{2,80})\)/g) || [];
  const cleaned = matches
    .map((m) => m.slice(1, -1).replace(/\\[nrt]/g, ' ').replace(/[^\x20-\x7E]/g, ''))
    .filter((s) => /[A-Za-z0-9]/.test(s));
  return cleaned.join('\n');
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function processReceiptFile(file, categories = [], onProgress) {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const dataUrl = await fileToDataUrl(file);

  if (isPdf) {
    onProgress?.(45);
    const pdfText = await extractTextFromPdfFile(file);
    onProgress?.(100);
    const parsed = parseReceiptText(pdfText, file.name, categories);
    return {
      ...parsed,
      rawText: pdfText || 'PDF uploaded — review or enter extracted details manually.',
      confidence: pdfText.length > 20 ? 78 : 40,
      imageDataUrl: '',
      isPdf: true,
      fileName: file.name,
    };
  }

  const result = await Tesseract.recognize(file, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(Math.round(m.progress * 100));
      }
    },
  });

  const text = result?.data?.text || '';
  const confidence = Math.round(result?.data?.confidence || 0);
  const parsed = parseReceiptText(text, file.name, categories);

  return {
    ...parsed,
    rawText: text,
    confidence,
    imageDataUrl: dataUrl,
    isPdf: false,
    fileName: file.name,
  };
}
