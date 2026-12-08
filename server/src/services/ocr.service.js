const fs = require('fs');
const path = require('path');
const Tesseract = require('tesseract.js');

const SERVER_ROOT = path.resolve(__dirname, '../..');
const HAS_LOCAL_TRAINEDDATA = fs.existsSync(path.join(SERVER_ROOT, 'eng.traineddata'));

const MONTH_MAP = {
  jan: 0, january: 0, '1an': 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8, '8ep': 8, '5ep': 8,
  oct: 9, october: 9, '0ct': 9,
  nov: 10, november: 10, n0v: 10,
  dec: 11, december: 11, '0ec': 11,
};

/**
 * Parse various expiry date formats found on Indian wholesale invoices:
 * - DD/MM/YYYY, DD-MM-YYYY
 * - DD-MMM-YYYY, DD MMM YYYY (e.g., 20-Oct-2027, tolerating OCR typos like 15-8ep-2027)
 * - MM/YYYY, MM-YYYY, MM/YY, MM-YY (sets to last day of that month)
 * - YYYY-MM-DD
 * Returns ISO date string YYYY-MM-DD or null.
 */
function parseExpiryDateString(raw) {
  if (!raw) return null;
  const s = raw.trim();

  // YYYY-MM-DD
  let m = s.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  if (m) {
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
  }

  // DD-MMM-YYYY or DD MMM YYYY (allows digit-like OCR confusions such as 8ep, 0ct)
  m = s.match(/\b(0?[1-9]|[12]\d|3[01])[-\s/]([a-zA-Z0-9]{3,9})[-\s/](20\d{2})\b/);
  if (m) {
    const monthIdx = MONTH_MAP[m[2].toLowerCase()];
    if (monthIdx !== undefined) {
      const d = new Date(Date.UTC(Number(m[3]), monthIdx, Number(m[1])));
      return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = s.match(/\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b/);
  if (m) {
    const d = new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
    return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
  }

  // MMM-YYYY or MMM YYYY or MMM/YY
  m = s.match(/\b([a-zA-Z0-9]{3,9})[-\s/](20\d{2}|\d{2})(?!\d)\b/);
  if (m) {
    const monthIdx = MONTH_MAP[m[1].toLowerCase()];
    if (monthIdx !== undefined) {
      const yr = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
      const d = new Date(Date.UTC(yr, monthIdx + 1, 0));
      return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
    }
  }

  // MM/YYYY or MM-YYYY or MM/YY or MM-YY
  m = s.match(/\b(0?[1-9]|1[0-2])[-/](20\d{2}|\d{2})(?!\d)\b/);
  if (m) {
    const yr = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
    const d = new Date(Date.UTC(yr, Number(m[1]), 0));
    return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
  }

  return null;
}

/**
 * Normalize text into alphanumeric tokens for fuzzy product matching.
 */
function tokenize(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !['pcs', 'pes', 'pc', 'ctn', 'box', 'nos', 'qty', 'pack', 'unit', 'units', 'dairy', 'beverages'].includes(t));
}

/**
 * Strip trailing packaging tokens (e.g. "2 Ctn", "4Box", "1Crate", "3 Crates", "28d")
 * that appear between product description and quantity on wholesale bills.
 */
function cleanProductDescription(desc) {
  return (desc || '')
    .replace(/^[\+\-•*\d]+[\.\)]?\s*/, '')
    .replace(/\b\d+\s*(?:ctn|cin|cn|box(?:es)?|crates?|trays?|packs?|pk|bdl|bd|dl|28d)\b\.?/gi, ' ')
    .replace(/\b28d\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Match an OCR-extracted item name against user's product catalog.
 */
function findBestProductMatch(extractedName, userProducts) {
  const clean = (extractedName || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  // 1. Exact or direct substring match
  const direct = userProducts.find((p) => {
    const pName = p.name.toLowerCase().trim();
    return pName === clean || pName.includes(clean) || clean.includes(pName);
  });
  if (direct) return direct;

  // 2. Token overlap scoring (handles "Maggi 2-Min Noodles 70g" <-> "Maggi Noodles 70g")
  const lineTokens = tokenize(clean);
  if (lineTokens.length === 0) return null;

  let bestProduct = null;
  let bestScore = 0;

  for (const p of userProducts) {
    const pTokens = tokenize(p.name);
    if (pTokens.length === 0) continue;

    let matches = 0;
    for (const pt of pTokens) {
      if (lineTokens.some((lt) => lt === pt || (lt.length >= 4 && pt.includes(lt)) || (pt.length >= 4 && lt.includes(pt)))) {
        matches += 1;
      }
    }

    const recall = matches / pTokens.length;
    const precision = matches / lineTokens.length;
    const score = (recall * 0.75) + (precision * 0.25);

    if (matches >= 2 && recall >= 0.55 && score > bestScore) {
      bestScore = score;
      bestProduct = p;
    } else if (pTokens.length === 1 && matches === 1 && score > bestScore) {
      bestScore = score;
      bestProduct = p;
    }
  }

  return bestProduct;
}

/**
 * Extract invoice metadata (supplierName, invoiceNumber, date) from OCR text.
 */
function extractInvoiceMetadata(text, distributors = []) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Invoice number detection
  let invoiceNumber = '';
  const invMatch = text.match(/(?:invoice\s*(?:no|num|#)|challan\s*(?:\/\s*inv)?\s*(?:no|#)|bill\s*no)\s*[:\-]?\s*([A-Z0-9\-\/]{4,24})/i)
    || text.match(/\b(INV-[A-Z0-9\-]{3,20})\b/i);
  if (invMatch) {
    invoiceNumber = invMatch[1].trim();
  }

  // Supplier detection: first check known distributors in DB
  let supplierName = '';
  const lowerText = text.toLowerCase();
  for (const dist of distributors) {
    if (dist.name && lowerText.includes(dist.name.toLowerCase())) {
      supplierName = dist.name;
      break;
    }
  }

  // Fallback: look for wholesale/traders/dairy/distributors header line (skip taglines & table headers)
  if (!supplierName) {
    const headerLine = lines.find((l) =>
      /(wholesale|distributors|traders|supplies|enterprises|agencies|dairy|mart)/i.test(l)
      && !/^(sr\.?|leading|authorized|tax invoice|cash memo|delivery challan|thank you|computer-generated|official)/i.test(l)
    );
    if (headerLine) {
      supplierName = headerLine.replace(/[^\w\s&.\-]/g, '').trim();
    }
  }

  return {
    invoiceNumber: invoiceNumber || `INV-OCR-${Date.now().toString().slice(-5)}`,
    supplierName: supplierName || 'Wholesale Supplier',
    date: new Date().toISOString().split('T')[0],
  };
}

/**
 * Parse line items (name, qty, rate, batchNumber, expiryDate) from OCR text.
 */
function parseInvoiceLines(rawText, userProducts = []) {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 3);
  const detected = [];

  const ignorePattern = /^(sr\.?|s\.no|item\s*description|product\s*description|subtotal|cgst|sgst|igst|net\s*payable|total\s*(?:payable|quantity|received)|gross\s*goods|round\s*off|terms|gstin|fssai|billed\s*to|consignee|invoice\s*(?:no|date|details)|dispatch|delivery\s*(?:vehicle|&)|payment\s*mode|authorized|receiver|computer-generated|official\s*wholesale|gala\s*no|shop\s*\d|store\s*id|route\s*order|leading\s*kirana|^\d+\.\s*(?:goods|interest|stock|subject|temperature|empty|any|thank))/i;

  for (const rawLine of lines) {
    if (ignorePattern.test(rawLine)) continue;

    let line = rawLine;
    let expiryDate = null;
    let batchNumber = '';

    // Extract optional Batch & Expiry from the line (tolerates OCR typos like "Balch:" & "15-8ep-2027")
    const expMatch = line.match(/(?:exp(?:iry)?\.?\s*[:\-]?\s*)(\d{1,2}[-/]\d{1,2}[-/]20\d{2}|\d{1,2}[-\s/][a-zA-Z0-9]{3,9}[-\s/]20\d{2}|(?:0?[1-9]|1[0-2])[-/](?:20\d{2}|\d{2})|[a-zA-Z]{3,9}[-\s/](?:20\d{2}|\d{2}))/i);
    if (expMatch) {
      expiryDate = parseExpiryDateString(expMatch[1]);
      line = line.replace(expMatch[0], ' ');
    }

    const batchMatch = line.match(/(?:b(?:at|al)c?h|b\.?\s*no|bn|lot)\s*[:\-#]?\s*([A-Z0-9\-]{2,16})/i);
    if (batchMatch) {
      batchNumber = batchMatch[1].trim();
      line = line.replace(batchMatch[0], ' ');
    }

    // Remove currency commas like "2,760.00" -> "2760.00" BEFORE checking separators
    const noCurrencyCommas = line.replace(/(\d),(\d{3})/g, '$1$2');

    // Comma / pipe / tab separated format (e.g. from text/CSV bills)
    if (/[,\t|]/.test(noCurrencyCommas)) {
      const sepParts = noCurrencyCommas.split(/[,\t|]/).map((s) => s.trim()).filter(Boolean);
      if (sepParts.length >= 2 && !/^\d+$/.test(sepParts[0]) && !/gstin|fssai|mob|hotline|route/i.test(sepParts[0])) {
        const name = sepParts[0].replace(/^\d+[\.\)]\s*/, '').trim();
        const qty = parseInt(sepParts[1].replace(/[^\d]/g, ''), 10);
        const rate = sepParts[2] ? parseFloat(sepParts[2].replace(/[^\d.]/g, '')) : 0;
        if (name.length >= 3 && !isNaN(qty) && qty > 0 && qty < 10000) {
          const matched = findBestProductMatch(name, userProducts);
          detected.push({
            name: matched ? matched.name : name,
            qty,
            rate: isNaN(rate) ? 0 : rate,
            batchNumber,
            expiryDate,
          });
          continue;
        }
      }
    }

    // Clean OCR artifacts like "cti30" -> "cti 30", "botte24" -> "botte 24"
    const cleaned = noCurrencyCommas
      .replace(/[₹$~]/g, ' ')
      .replace(/([a-zA-Z\/])(\d{1,4}\s*(?:pcs?\.?|pes\.?|pkts?\.?|tubs?\.?|btls?\.?|bottles?\.?|tetra|units?))/gi, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();

    // Standard OCR invoice table row:
    // "... <qty|garbled_qty> [unit.] <rate> <total>"
    const tableRowMatch = cleaned.match(
      /^(?:[\+\d]+[\.\)]?\s+)?(.+?)\s+([^\s]{1,6})\s*(?:pcs?\.?|pes\.?|pkts?\.?|tubs?\.?|btls?\.?|bottles?\.?|tetra|units?\.?|kg|ltr|l)?\s+(\d+(?:\.\d{1,2})?)\s+(\d+\.\d{2})$/i
    );
    if (tableRowMatch) {
      const descPart = cleanProductDescription(tableRowMatch[1]);
      const rawQtyToken = tableRowMatch[2];
      let qty = /^\d{1,5}$/.test(rawQtyToken) ? parseInt(rawQtyToken, 10) : NaN;
      let rate = parseFloat(tableRowMatch[3]);
      const total = parseFloat(tableRowMatch[4]);

      // Sanity-fix OCR missing decimal in rate (e.g., 2200 instead of 22.00)
      if (rate >= 100 && total > 0 && ((isNaN(qty) && rate > total) || (!isNaN(qty) && qty * rate > total * 2))) {
        rate = rate / 100;
      }

      // Recover truncated or OCR-garbled quantity (e.g. "Ir)" with Rate 12.00 and Total 576.00 → 48)
      if (rate > 0 && total > 0 && (isNaN(qty) || Math.abs(qty * rate - total) > 1)) {
        const inferredQty = Math.round(total / rate);
        if (inferredQty > 0 && inferredQty < 10000 && Math.abs(inferredQty * rate - total) < 0.5) {
          qty = inferredQty;
        }
      }

      if (!isNaN(qty) && qty > 0 && qty < 10000 && descPart.length >= 2) {
        const matched = findBestProductMatch(descPart, userProducts);
        detected.push({
          name: matched ? matched.name : descPart,
          qty,
          rate: isNaN(rate) ? 0 : rate,
          batchNumber,
          expiryDate,
        });
        continue;
      }
    }

    // Simpler row: "Product Name   Qty   [Rate]"
    const simpleMatch = cleaned.match(/^(?:[\+\d]+[\.\)]?\s+)?([a-zA-Z][a-zA-Z0-9\s\-&'.\/]{2,}?)\s+(\d{1,4})(?:\s+(\d+(?:\.\d{1,2})?))?$/);
    if (simpleMatch) {
      const descPart = cleanProductDescription(simpleMatch[1]);
      const qty = parseInt(simpleMatch[2], 10);
      const rate = simpleMatch[3] ? parseFloat(simpleMatch[3]) : 0;
      if (qty > 0 && qty < 10000 && !/mumbai|chembur|road|station|cold\s*chain/i.test(descPart)) {
        const matched = findBestProductMatch(descPart, userProducts);
        if (matched) {
          detected.push({
            name: matched.name,
            qty,
            rate: isNaN(rate) ? 0 : rate,
            batchNumber,
            expiryDate,
          });
        }
      }
    }
  }

  return detected;
}

/**
 * Run real Tesseract OCR on an uploaded image buffer.
 */
async function extractTextFromImageBuffer(buffer) {
  const options = { logger: () => {} };
  if (HAS_LOCAL_TRAINEDDATA) {
    options.cachePath = SERVER_ROOT;
  }
  const result = await Tesseract.recognize(buffer, 'eng', options);
  return {
    text: result?.data?.text || '',
    confidence: Math.round(result?.data?.confidence || 0),
  };
}

module.exports = {
  extractTextFromImageBuffer,
  extractInvoiceMetadata,
  parseInvoiceLines,
  findBestProductMatch,
  parseExpiryDateString,
};
