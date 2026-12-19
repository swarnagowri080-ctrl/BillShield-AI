import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { extractText } from 'unpdf';
import type { BillCategory, BillLineItem, HospitalBill } from './src/types/audit.ts';
import { parseHospitalBillFromPdfText } from './server/pdfTextParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_BASE64_LENGTH = 22 * 1024 * 1024; // ~15 MB raw file encoded in base64

const ALLOWED_CATEGORIES: BillCategory[] = [
  'Registration',
  'Room charges',
  'Doctor consultation',
  'Nursing',
  'Laboratory',
  'Radiology',
  'Pharmacy',
  'Consumables',
  'Procedure',
  'Miscellaneous',
];

function sanitizeText(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim();
}

function roundCurrency(value: unknown): number {
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.-]/g, '');
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) return 0;
    return Math.round((parsed + Number.EPSILON) * 100) / 100;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function normalizeCategory(raw: unknown): BillCategory {
  const text = sanitizeText(raw).toLowerCase();
  const exact = ALLOWED_CATEGORIES.find((c) => c.toLowerCase() === text);
  if (exact) return exact;
  if (/room|bed|ward|icu|nicu|suite|accommodation/.test(text)) return 'Room charges';
  if (/consult|doctor|physician|surgeon|visit|specialist|prof/.test(text)) return 'Doctor consultation';
  if (/nurs/.test(text)) return 'Nursing';
  if (/lab|path|blood|urine|micro|biochem|hemat/.test(text)) return 'Laboratory';
  if (/radio|x-?ray|xray|mri|ct|scan|ultra|usg|echo|imaging/.test(text)) return 'Radiology';
  if (/pharm|med|drug|tablet|capsule|inj|syrup|iv fluid/.test(text)) return 'Pharmacy';
  if (/consum|dispos|surgical|implant|glove|syringe|kit|dressing/.test(text)) return 'Consumables';
  if (/proc|surg|operat|ot|anest|dialysis|endoscop/.test(text)) return 'Procedure';
  if (/reg|admiss|file|mrn/.test(text)) return 'Registration';
  return 'Miscellaneous';
}

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

const EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    extractionConfidence: {
      type: 'number',
      description: 'Overall document extraction confidence from 0 to 100.',
    },
    patient: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        patientId: { type: 'string' },
        age: { type: 'string' },
        gender: { type: 'string' },
        admissionDate: { type: 'string', description: 'YYYY-MM-DD if printed, otherwise empty string' },
        dischargeDate: { type: 'string', description: 'YYYY-MM-DD if printed, otherwise empty string' },
      },
      required: ['name', 'patientId', 'age', 'gender', 'admissionDate', 'dischargeDate'],
    },
    hospital: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        address: { type: 'string' },
        billNumber: { type: 'string' },
        billDate: { type: 'string', description: 'YYYY-MM-DD if printed, otherwise empty string' },
        gstNumber: { type: 'string' },
      },
      required: ['name', 'address', 'billNumber', 'billDate', 'gstNumber'],
    },
    admission: {
      type: 'object',
      properties: {
        department: { type: 'string' },
        doctor: { type: 'string' },
        diagnosisOrProcedure: { type: 'string' },
        insuranceProvider: { type: 'string' },
        policyOrClaimNumber: { type: 'string' },
        isPackageCase: { type: 'boolean' },
        packageName: { type: 'string' },
      },
      required: ['department', 'doctor', 'diagnosisOrProcedure', 'insuranceProvider', 'policyOrClaimNumber'],
    },
    summary: {
      type: 'object',
      properties: {
        grossAmount: { type: 'number' },
        discount: { type: 'number' },
        insuranceContribution: { type: 'number' },
        advancePaid: { type: 'number' },
        patientPayable: { type: 'number' },
      },
      required: ['grossAmount', 'discount', 'insuranceContribution', 'advancePaid', 'patientPayable'],
    },
    lineItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          date: { type: 'string', description: 'YYYY-MM-DD if printed, otherwise empty string' },
          category: {
            type: 'string',
            enum: ALLOWED_CATEGORIES,
          },
          description: { type: 'string' },
          code: { type: 'string' },
          quantity: { type: 'number' },
          unitPrice: { type: 'number' },
          tax: { type: 'number' },
          discount: { type: 'number' },
          lineTotal: { type: 'number' },
          extractionConfidence: { type: 'number' },
          sourcePage: { type: 'number' },
        },
        required: ['date', 'category', 'description', 'code', 'quantity', 'unitPrice', 'tax', 'discount', 'lineTotal'],
      },
    },
  },
  required: ['extractionConfidence', 'patient', 'hospital', 'admission', 'summary', 'lineItems'],
};

const SYSTEM_INSTRUCTION =
  'You are a fast, exact hospital bill transcription engine. Extract all details from the provided hospital bill verbatim as printed on the document. Preserve exact patient details, hospital details, bill numbers, dates (YYYY-MM-DD when printed, otherwise ""), summary totals, and every itemized charge row exactly as printed. Never invent values or alter printed totals. Return "" for missing text fields and 0 for missing numeric fields.';

async function runInteractionWithTimeout(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['interactions']['create']>[0],
  timeoutMs: number
) {
  const promise = ai.interactions.create(params);
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('EXTRACTION_TIMEOUT')), timeoutMs);
    promise.finally(() => clearTimeout(timer));
  });
  return Promise.race([promise, timeoutPromise]);
}

function isTransientOrQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|service_unavailable|high demand|429|RESOURCE_EXHAUSTED|EXTRACTION_TIMEOUT|timeout/i.test(msg);
}

function isAuthError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /PERMISSION_DENIED|API_KEY_INVALID|401|403/i.test(msg);
}

function assembleNormalizedBill(
  parsed: Partial<HospitalBill>,
  meta: { fileName: string; fileSizeBytes: number; mimeType: string }
): HospitalBill {
  const rawItems = Array.isArray(parsed?.lineItems) ? parsed.lineItems : [];
  const rawPatient = parsed?.patient ?? ({} as Partial<HospitalBill['patient']>);
  const rawHospital = parsed?.hospital ?? ({} as Partial<HospitalBill['hospital']>);
  const rawSummary = parsed?.summary ?? ({} as Partial<HospitalBill['summary']>);

  const normalizedItems: BillLineItem[] = rawItems.map((item, idx) => {
    const qty = Number(item?.quantity);
    const unitPrice = roundCurrency(item?.unitPrice);
    const tax = roundCurrency(item?.tax);
    const discount = roundCurrency(item?.discount);
    const lineTotal = roundCurrency(item?.lineTotal);
    const confRaw = Number(item?.extractionConfidence);
    const pageRaw = Number(item?.sourcePage);

    return {
      id: `LI-${String(idx + 1).padStart(3, '0')}`,
      date: sanitizeText(item?.date),
      category: normalizeCategory(item?.category),
      description: sanitizeText(item?.description) || `Line Item ${idx + 1}`,
      code: sanitizeText(item?.code),
      quantity: Number.isFinite(qty) && qty >= 0 ? qty : 1,
      unitPrice,
      tax,
      discount,
      lineTotal,
      extractionConfidence: Number.isFinite(confRaw)
        ? Math.min(100, Math.max(0, Math.round(confRaw)))
        : 90,
      sourcePage: Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.round(pageRaw) : 1,
    };
  });

  const overallConfRaw = Number(parsed?.extractionConfidence);
  return {
    id: `BILL-${Date.now()}`,
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    fileType: meta.mimeType,
    uploadedAt: new Date().toISOString(),
    isDemo: false,
    extractionConfidence: Number.isFinite(overallConfRaw)
      ? Math.min(100, Math.max(0, Math.round(overallConfRaw)))
      : 90,
    patient: {
      name: sanitizeText(rawPatient.name),
      patientId: sanitizeText(rawPatient.patientId),
      age: sanitizeText(rawPatient.age),
      gender: sanitizeText(rawPatient.gender),
      admissionDate: sanitizeText(rawPatient.admissionDate),
      dischargeDate: sanitizeText(rawPatient.dischargeDate),
    },
    hospital: {
      name: sanitizeText(rawHospital.name),
      address: sanitizeText(rawHospital.address),
      billNumber: sanitizeText(rawHospital.billNumber),
      billDate: sanitizeText(rawHospital.billDate),
      gstNumber: sanitizeText(rawHospital.gstNumber),
    },
    admission: {
      department: sanitizeText(parsed?.admission?.department),
      doctor: sanitizeText(parsed?.admission?.doctor),
      diagnosisOrProcedure: sanitizeText(parsed?.admission?.diagnosisOrProcedure),
      insuranceProvider: sanitizeText(parsed?.admission?.insuranceProvider),
      policyOrClaimNumber: sanitizeText(parsed?.admission?.policyOrClaimNumber),
      isPackageCase: Boolean(parsed?.admission?.isPackageCase),
      packageName: sanitizeText(parsed?.admission?.packageName),
    },
    summary: {
      grossAmount: roundCurrency(rawSummary.grossAmount),
      discount: roundCurrency(rawSummary.discount),
      insuranceContribution: roundCurrency(rawSummary.insuranceContribution),
      advancePaid: roundCurrency(rawSummary.advancePaid),
      patientPayable: roundCurrency(rawSummary.patientPayable),
    },
    lineItems: normalizedItems,
  };
}

interface ExtractBillBody {
  fileBase64?: unknown;
  mimeType?: unknown;
  fileName?: unknown;
  fileSizeBytes?: unknown;
  explicitUserConsent?: unknown;
}

const app = express();
app.use(express.json({ limit: '30mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/extract-bill', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as ExtractBillBody;

  if (body.explicitUserConsent !== true) {
    res.status(400).json({
      ok: false,
      error: 'Please confirm authorization before extracting document details.',
    });
    return;
  }

  const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    res.status(400).json({
      ok: false,
      error: 'Unsupported file format. Please upload a PDF, JPG, or PNG hospital bill.',
    });
    return;
  }

  const rawBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
  const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
  if (!cleanBase64 || cleanBase64.length > MAX_BASE64_LENGTH) {
    res.status(400).json({
      ok: false,
      error: 'Uploaded file is empty or exceeds the 15 MB limit.',
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      ok: false,
      error:
        'Server extraction key (GEMINI_API_KEY) is not configured. Add it in Settings > Secrets to extract PDF and image bills.',
    });
    return;
  }

  const fileName = sanitizeText(body.fileName) || 'Uploaded_Hospital_Bill';
  const fileSizeBytes = Number.isFinite(Number(body.fileSizeBytes))
    ? Math.max(0, Number(body.fileSizeBytes))
    : 0;
  const meta = { fileName, fileSizeBytes, mimeType };

  // Fast path for text-based PDFs: extract raw page text first (~150ms)
  let extractedPdfPages: string[] = [];
  let hasSelectablePdfText = false;
  if (mimeType === 'application/pdf') {
    try {
      const pdfBytes = new Uint8Array(Buffer.from(cleanBase64, 'base64'));
      const pdfRes = await extractText(pdfBytes, { mergePages: false });
      extractedPdfPages = Array.isArray(pdfRes.text) ? pdfRes.text : [String(pdfRes.text ?? '')];
      const joined = extractedPdfPages.join('\n').trim();
      hasSelectablePdfText = joined.length >= 40;
    } catch (pdfErr) {
      console.warn('[extract-bill] unpdf pre-extract skipped:', pdfErr instanceof Error ? pdfErr.message : pdfErr);
    }
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 22000,
    },
  });

  const modelInput = hasSelectablePdfText
    ? [
        {
          type: 'text' as const,
          text:
            'Transcribe the exact patient details, hospital details, treatment/coverage details, billing summary totals, and every itemized line item from the following hospital bill PDF text into JSON:\n\n' +
            extractedPdfPages
              .map((pageText, i) => `--- PAGE ${i + 1} ---\n${pageText}`)
              .join('\n\n')
              .slice(0, 60000),
        },
      ]
    : [
        {
          type: (mimeType === 'application/pdf' ? 'document' : 'image') as 'document' | 'image',
          mime_type: mimeType,
          data: cleanBase64,
        },
        {
          type: 'text' as const,
          text: 'Transcribe the exact patient details, hospital details, treatment/coverage details, billing summary totals, and every itemized line item visible in this hospital bill document as JSON.',
        },
      ];

  const attemptExtraction = async (model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen', timeoutMs: number) => {
    const interaction = await runInteractionWithTimeout(
      ai,
      {
        model,
        store: false,
        system_instruction: SYSTEM_INSTRUCTION,
        ...(model === 'gemini-4-hydrogen' ? { generation_config: { thinking_level: 'low' as const } } : {}),
        input: modelInput,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: EXTRACTION_SCHEMA,
        },
      },
      timeoutMs
    );

    const rawText = ('output_text' in interaction ? interaction.output_text : undefined)?.trim();
    if (!rawText) {
      throw new Error('EMPTY_EXTRACTION');
    }
    const parsed = JSON.parse(stripJsonFences(rawText)) as Partial<HospitalBill>;
    return assembleNormalizedBill(parsed, meta);
  };

  let lastErr: unknown = null;

  try {
    const bill = await attemptExtraction('gemini-3.5-flash-lite', hasSelectablePdfText ? 16000 : 24000);
    if (
      bill.lineItems.length === 0 &&
      !bill.hospital.name &&
      !bill.patient.name &&
      bill.summary.grossAmount === 0
    ) {
      res.status(422).json({
        ok: false,
        error: 'No billing details were detected in this file. Please upload a clear, itemized hospital bill.',
      });
      return;
    }
    res.json({ ok: true, bill });
    return;
  } catch (err1) {
    lastErr = err1;
    console.warn('[extract-bill] Primary model failed:', err1 instanceof Error ? err1.message : err1);
    if (isAuthError(err1)) {
      res.status(403).json({
        ok: false,
        error: 'The configured GEMINI_API_KEY was rejected or lacks permission. Please verify it in Settings > Secrets.',
      });
      return;
    }

    // Try secondary model only on transient errors (503/timeout), skip if 429 already reported
    if (isTransientOrQuotaError(err1)) {
      try {
        const bill = await attemptExtraction('gemini-4-hydrogen', hasSelectablePdfText ? 16000 : 24000);
        res.json({ ok: true, bill });
        return;
      } catch (err2) {
        lastErr = err2;
        console.warn('[extract-bill] Secondary model failed:', err2 instanceof Error ? err2.message : err2);
      }
    }
  }

  // If the uploaded PDF had real selectable text and Gemini is temporarily busy/rate-limited,
  // parse the genuine extracted PDF text deterministically so PDFs remain reliable.
  if (hasSelectablePdfText) {
    const parsedFromPdfText = parseHospitalBillFromPdfText(extractedPdfPages, meta);
    if (
      parsedFromPdfText.lineItems.length > 0 ||
      parsedFromPdfText.hospital.name ||
      parsedFromPdfText.patient.name ||
      parsedFromPdfText.summary.grossAmount > 0
    ) {
      res.json({ ok: true, bill: parsedFromPdfText });
      return;
    }
  }

  const msg = lastErr instanceof Error ? lastErr.message : String(lastErr);
  if (/503|service_unavailable|high demand/i.test(msg)) {
    res.status(503).json({
      ok: false,
      error: 'The document analysis service is experiencing high demand right now. Please try again in a few seconds.',
    });
    return;
  }
  if (/429|RESOURCE_EXHAUSTED/i.test(msg)) {
    res.status(429).json({
      ok: false,
      error: 'Daily extraction quota was reached for your API key. Please wait or check Settings > Secrets.',
    });
    return;
  }
  if (msg === 'EXTRACTION_TIMEOUT') {
    res.status(504).json({
      ok: false,
      error: 'Document analysis timed out. Please try a smaller PDF or a clearer photo.',
    });
    return;
  }

  res.status(500).json({
    ok: false,
    error: 'Could not extract billing details from this file. Please ensure it is a readable hospital bill PDF or image.',
  });
});

app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    res.status(413).json({
      ok: false,
      error: 'The uploaded PDF or image is too large to transfer. Please upload a file under 15 MB.',
    });
    return;
  }
  if (err instanceof SyntaxError && err.status === 400) {
    res.status(400).json({
      ok: false,
      error: 'Invalid upload payload. Please select the file again.',
    });
    return;
  }
  next(err);
});

async function startServer() {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BillShield AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
