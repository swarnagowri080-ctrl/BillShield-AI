import type { BillCategory, BillLineItem, HospitalBill } from '../src/types/audit.ts';

function sanitize(value: string): string {
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
}

function roundNum(raw: string | number): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.round((raw + Number.EPSILON) * 100) / 100 : 0;
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? Math.round((parsed + Number.EPSILON) * 100) / 100 : 0;
}

function normalizeDateString(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    if (Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return `${year}-${month}-${day}`;
    }
  }

  // DD MMM YYYY (e.g., 12 Nov 2026)
  const months: Record<string, string> = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  };
  const named = s.match(/^(\d{1,2})[\s\-]([A-Za-z]{3,9})[\s,\-]+(\d{4})$/);
  if (named) {
    const m = months[named[2].slice(0, 3).toLowerCase()];
    if (m) {
      return `${named[3]}-${m}-${named[1].padStart(2, '0')}`;
    }
  }
  return '';
}

function extractLabeledValue(fullText: string, patterns: RegExp[]): string {
  for (const rx of patterns) {
    const match = fullText.match(rx);
    if (match && match[1]) {
      const val = sanitize(match[1]);
      if (val) return val;
    }
  }
  return '';
}

function extractLabeledAmount(fullText: string, patterns: RegExp[]): number {
  for (const rx of patterns) {
    const match = fullText.match(rx);
    if (match && match[1]) {
      const val = roundNum(match[1]);
      if (Number.isFinite(val)) return val;
    }
  }
  return 0;
}

function inferCategory(desc: string): BillCategory {
  const lower = desc.toLowerCase();
  if (/room|bed|ward|icu|nicu|suite|accommodation/.test(lower)) return 'Room charges';
  if (/consult|doctor|physician|surgeon|visit|specialist|prof/.test(lower)) return 'Doctor consultation';
  if (/nurs/.test(lower)) return 'Nursing';
  if (/lab|cbc|blood|urine|pathology|panel|profile|culture|lipid|liver|kidney|hba1c|serum/.test(lower)) return 'Laboratory';
  if (/x-?ray|xray|mri|ct\s*scan|ultrasound|usg|echo|ecg|imaging|radiolog/.test(lower)) return 'Radiology';
  if (/pharm|med|tablet|capsule|inj|syrup|iv\s*fluid|saline|antibiotic|paracetamol/.test(lower)) return 'Pharmacy';
  if (/consum|syringe|glove|drape|kit|suture|catheter|gauze|dressing|cannula|implant/.test(lower)) return 'Consumables';
  if (/proc|surg|operat|ot\b|theatre|anest|endoscop|dialysis|package/.test(lower)) return 'Procedure';
  if (/reg|admission|file\s*charge|mrn/.test(lower)) return 'Registration';
  return 'Miscellaneous';
}

export function parseHospitalBillFromPdfText(
  pages: string[],
  meta: { fileName: string; fileSizeBytes: number; mimeType: string }
): HospitalBill {
  const joined = pages.join('\n');
  const lines = pages
    .flatMap((pageText, pageIdx) =>
      pageText
        .split(/\r?\n/)
        .map((line) => ({ line: sanitize(line), page: pageIdx + 1 }))
    )
    .filter((entry) => entry.line.length > 0);

  const firstHospitalCandidate =
    lines.find((l) => /hospital|medical|clinic|health|care|institute|diagnostics|infirmary/i.test(l.line))?.line ||
    lines[0]?.line ||
    '';

  const hospitalName =
    extractLabeledValue(joined, [
      /(?:hospital\s*name|facility\s*name|provider)\s*[:\-]\s*([^\n,|;]+)/i,
    ]) || firstHospitalCandidate;

  const hospitalAddress = extractLabeledValue(joined, [
    /(?:address|location)\s*[:\-]\s*([^\n]+)/i,
  ]);

  const billNumber = extractLabeledValue(joined, [
    /(?:bill\s*(?:no|number|#)|invoice\s*(?:no|number|#)|receipt\s*(?:no|number|#))\s*[:\-]?\s*([A-Z0-9\-\/]+)/i,
  ]);

  const billDateRaw = extractLabeledValue(joined, [
    /(?:bill\s*date|invoice\s*date|date\s*of\s*bill)\s*[:\-]?\s*([0-9A-Za-z\-\/,\s]{6,20})/i,
  ]);

  const gstNumber = extractLabeledValue(joined, [
    /(?:gstin|gst\s*(?:no|number|id)?|tax\s*id)\s*[:\-]?\s*([A-Z0-9]{8,20})/i,
  ]);

  const patientName = extractLabeledValue(joined, [
    /(?:patient\s*name|name\s*of\s*patient|patient)\s*[:\-]\s*([A-Za-z.\s]{2,60}?)(?=\s+(?:uhid|patient\s*id|id|age|gender|sex|adm|bill|\n|$))/i,
    /(?:patient\s*name)\s*[:\-]\s*([^\n]+)/i,
  ]);

  const patientId = extractLabeledValue(joined, [
    /(?:uhid|mrn|patient\s*id|reg(?:istration)?\s*(?:no|id))\s*[:\-]?\s*([A-Z0-9\-\/]+)/i,
  ]);

  const age = extractLabeledValue(joined, [
    /(?:age)\s*[:\-]?\s*(\d{1,3}(?:\s*(?:yrs?|years?))?)/i,
  ]);

  const gender = extractLabeledValue(joined, [
    /(?:gender|sex)\s*[:\-]?\s*(Male|Female|Other|M|F)/i,
  ]);

  const admissionDateRaw = extractLabeledValue(joined, [
    /(?:admission\s*date|date\s*of\s*admission|admitted(?:\s*on)?|doa)\s*[:\-]?\s*([0-9A-Za-z\-\/,\s]{6,20})/i,
  ]);

  const dischargeDateRaw = extractLabeledValue(joined, [
    /(?:discharge\s*date|date\s*of\s*discharge|discharged(?:\s*on)?|dod)\s*[:\-]?\s*([0-9A-Za-z\-\/,\s]{6,20})/i,
  ]);

  const department = extractLabeledValue(joined, [
    /(?:department|specialty|ward)\s*[:\-]\s*([^\n,|;]+)/i,
  ]);
  const doctor = extractLabeledValue(joined, [
    /(?:consulting\s*doctor|attending\s*doctor|doctor|consultant|surgeon)\s*[:\-]\s*([^\n,|;]+)/i,
  ]);
  const diagnosis = extractLabeledValue(joined, [
    /(?:diagnosis|procedure|treatment)\s*[:\-]\s*([^\n]+)/i,
  ]);
  const insuranceProvider = extractLabeledValue(joined, [
    /(?:insurance(?:\s*provider|\s*company)?|tpa|payer)\s*[:\-]\s*([^\n,|;]+)/i,
  ]);
  const policyOrClaimNumber = extractLabeledValue(joined, [
    /(?:policy\s*(?:no|number)|claim\s*(?:no|number|id))\s*[:\-]?\s*([A-Z0-9\-\/]+)/i,
  ]);

  // Parse itemized charge rows from PDF lines
  const parsedItems: BillLineItem[] = [];
  const skipSummaryLine = /\b(gross\s*(?:total|amount)|sub\s*total|subtotal|net\s*payable|patient\s*payable|total\s*payable|amount\s*payable|balance\s*due|total\s*discount|insurance\s*(?:paid|share|contribution)|advance\s*paid|amount\s*received)\b/i;

  for (const entry of lines) {
    const line = entry.line;
    if (skipSummaryLine.test(line)) continue;

    // Look for date + description + qty/rate/total or description + numbers at end of line
    const dateMatch = line.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/);
    const rowDate = dateMatch ? normalizeDateString(dateMatch[1]) : '';

    // Pattern A: Qty X Rate Y ... Total Z
    const qtyRateTotal = line.match(
      /(.+?)\s+(?:qty|quantity)?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s+(?:rate|unit\s*price|@)?\s*[:\-]?\s*(?:₹|\$|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)(?:.*?(?:tax)\s*[:\-]?\s*([\d,]+(?:\.\d{1,2})?))?.*?(?:total|amt|amount)?\s*[:\-]?\s*(?:₹|\$|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)\s*$/i
    );
    if (qtyRateTotal) {
      const rawDesc = sanitize(qtyRateTotal[1].replace(/^\d+[.)]\s*/, '').replace(dateMatch?.[1] || '', ''));
      const qty = Number(qtyRateTotal[2]) || 1;
      const unitPrice = roundNum(qtyRateTotal[3]);
      const tax = qtyRateTotal[4] ? roundNum(qtyRateTotal[4]) : 0;
      const lineTotal = roundNum(qtyRateTotal[5]);
      if (rawDesc.length >= 2 && (lineTotal > 0 || unitPrice > 0)) {
        parsedItems.push({
          id: `LI-${String(parsedItems.length + 1).padStart(3, '0')}`,
          date: rowDate || normalizeDateString(admissionDateRaw) || normalizeDateString(billDateRaw),
          category: inferCategory(rawDesc),
          description: rawDesc,
          code: '',
          quantity: qty,
          unitPrice,
          tax,
          discount: 0,
          lineTotal: lineTotal || roundNum(qty * unitPrice + tax),
          extractionConfidence: 84,
          sourcePage: entry.page,
        });
        continue;
      }
    }

    // Pattern B: Description followed by trailing numeric columns (e.g., "CBC Test  1  600  600")
    const colsMatch = line.match(
      /^(.{3,}?)\s+(\d+(?:\.\d+)?)\s+(?:₹|\$|rs\.?)?\s*([\d,]+(?:\.\d{1,2})?)\s+(?:₹|\$|rs\.?)?\s*([\d,]+(?:\.\d{1,2})?)\s*$/i
    );
    if (colsMatch) {
      const rawDesc = sanitize(colsMatch[1].replace(/^\d+[.)]\s*/, '').replace(dateMatch?.[1] || '', ''));
      const qty = Number(colsMatch[2]) || 1;
      const unitPrice = roundNum(colsMatch[3]);
      const lineTotal = roundNum(colsMatch[4]);
      if (rawDesc.length >= 2 && lineTotal > 0) {
        parsedItems.push({
          id: `LI-${String(parsedItems.length + 1).padStart(3, '0')}`,
          date: rowDate || normalizeDateString(admissionDateRaw) || normalizeDateString(billDateRaw),
          category: inferCategory(rawDesc),
          description: rawDesc,
          code: '',
          quantity: qty,
          unitPrice,
          tax: 0,
          discount: 0,
          lineTotal,
          extractionConfidence: 82,
          sourcePage: entry.page,
        });
        continue;
      }
    }

    // Pattern C: Description + single trailing currency amount (exclude header/metadata lines)
    if (!/(?:bill\s*no|uhid|patient|hospital|gst|date|admission|discharge|invoice|phone|email|address)/i.test(line)) {
      const singleAmt = line.match(/^(.{4,}?)\s+(?:₹|\$|rs\.?|inr)?\s*([\d,]+\.\d{2}|[\d,]{3,})\s*$/i);
      if (singleAmt) {
        const rawDesc = sanitize(singleAmt[1].replace(/^\d+[.)]\s*/, '').replace(dateMatch?.[1] || '', ''));
        const amt = roundNum(singleAmt[2]);
        if (rawDesc.length >= 3 && amt > 0 && amt < 100000000) {
          parsedItems.push({
            id: `LI-${String(parsedItems.length + 1).padStart(3, '0')}`,
            date: rowDate || normalizeDateString(admissionDateRaw) || normalizeDateString(billDateRaw),
            category: inferCategory(rawDesc),
            description: rawDesc,
            code: '',
            quantity: 1,
            unitPrice: amt,
            tax: 0,
            discount: 0,
            lineTotal: amt,
            extractionConfidence: 78,
            sourcePage: entry.page,
          });
        }
      }
    }
  }

  const itemsSum = parsedItems.reduce((s, i) => s + i.lineTotal, 0);
  const grossAmount =
    extractLabeledAmount(joined, [
      /(?:gross\s*(?:amount|total|bill)|total\s*bill\s*amount|sub\s*total|total\s*charges)\s*[:\-]?\s*(?:₹|\$|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,
    ]) || roundNum(itemsSum);

  const discount = extractLabeledAmount(joined, [
    /(?:hospital\s*discount|total\s*discount|discount)\s*[:\-]?\s*(?:₹|\$|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  ]);

  const insuranceContribution = extractLabeledAmount(joined, [
    /(?:insurance\s*(?:contribution|paid|approved|share)|tpa\s*approved)\s*[:\-]?\s*(?:₹|\$|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  ]);

  const advancePaid = extractLabeledAmount(joined, [
    /(?:advance\s*(?:paid|received|deposit)|deposit\s*paid)\s*[:\-]?\s*(?:₹|\$|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  ]);

  const explicitPayable = extractLabeledAmount(joined, [
    /(?:patient\s*payable|net\s*payable|balance\s*payable|amount\s*payable|final\s*payable)\s*[:\-]?\s*(?:₹|\$|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  ]);

  const patientPayable =
    explicitPayable || Math.max(0, roundNum(grossAmount - discount - insuranceContribution - advancePaid));

  return {
    id: `BILL-${Date.now()}`,
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    fileType: meta.mimeType,
    uploadedAt: new Date().toISOString(),
    isDemo: false,
    extractionConfidence: parsedItems.length > 0 ? 84 : 70,
    patient: {
      name: patientName,
      patientId,
      age,
      gender:
        gender.toUpperCase() === 'M'
          ? 'Male'
          : gender.toUpperCase() === 'F'
            ? 'Female'
            : gender,
      admissionDate: normalizeDateString(admissionDateRaw),
      dischargeDate: normalizeDateString(dischargeDateRaw),
    },
    hospital: {
      name: hospitalName,
      address: hospitalAddress,
      billNumber,
      billDate: normalizeDateString(billDateRaw),
      gstNumber,
    },
    admission: {
      department,
      doctor,
      diagnosisOrProcedure: diagnosis,
      insuranceProvider,
      policyOrClaimNumber,
      isPackageCase: /package/i.test(joined),
      packageName: '',
    },
    summary: {
      grossAmount,
      discount,
      insuranceContribution,
      advancePaid,
      patientPayable,
    },
    lineItems: parsedItems,
  };
}
