/**
 * Optional Server-Side Gemini Integration Reference (NOT bundled into the browser client).
 *
 * Architectural safeguards enforced here:
 * 1. Runs strictly on the server using process.env.GEMINI_API_KEY (never exposed to browser).
 * 2. Requires explicit user consent before transmitting any uploaded bill image/PDF.
 * 3. Uses structured JSON output via Interactions API (ai.interactions.create).
 * 4. Validates and normalizes returned JSON; rejects malformed/incomplete responses.
 * 5. Flags low-confidence extractions for mandatory manual review.
 * 6. NEVER relies on the LLM for arithmetic checks — all math runs deterministically in TypeScript.
 */
import { GoogleGenAI } from '@google/genai';
import type { HospitalBill } from '../src/types/audit';
import { normalizeBillData, validateExtractedData } from '../src/services/billService';

export interface GeminiExtractionRequest {
  fileBase64: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileName: string;
  fileSizeBytes: number;
  explicitUserConsent: boolean;
}

export interface GeminiExtractionResponse {
  ok: boolean;
  requiresManualReview: boolean;
  bill?: HospitalBill;
  error?: string;
}

const EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    extractionConfidence: { type: 'number', description: 'Overall OCR extraction confidence 0-100.' },
    patient: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        patientId: { type: 'string' },
        age: { type: 'string' },
        gender: { type: 'string' },
        admissionDate: { type: 'string', description: 'YYYY-MM-DD' },
        dischargeDate: { type: 'string', description: 'YYYY-MM-DD' },
      },
      required: ['admissionDate', 'dischargeDate'],
    },
    hospital: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        address: { type: 'string' },
        billNumber: { type: 'string' },
        billDate: { type: 'string', description: 'YYYY-MM-DD' },
        gstNumber: { type: 'string' },
      },
      required: ['name', 'billNumber'],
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
      required: ['grossAmount', 'patientPayable'],
    },
    lineItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          date: { type: 'string' },
          category: { type: 'string' },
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
        required: ['description', 'quantity', 'unitPrice', 'lineTotal'],
      },
    },
  },
  required: ['extractionConfidence', 'patient', 'hospital', 'summary', 'lineItems'],
};

export async function extractBillWithGeminiServerSide(
  req: GeminiExtractionRequest
): Promise<GeminiExtractionResponse> {
  if (!req.explicitUserConsent) {
    return {
      ok: false,
      requiresManualReview: true,
      error: 'Explicit user consent is required before sending document data to AI extraction.',
    };
  }

  if (!process.env.GEMINI_API_KEY) {
    return {
      ok: false,
      requiresManualReview: true,
      error: 'Server GEMINI_API_KEY is not configured. Falling back to manual review or local demo mode.',
    };
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const contentType = req.mimeType === 'application/pdf' ? 'document' : 'image';
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false, // Do not retain sensitive medical billing documents server-side
      system_instruction:
        'Extract structured hospital bill fields faithfully. Do not invent missing prices or recalculate totals; transcribe printed numbers verbatim and report realistic confidence scores (0-100).',
      input: [
        {
          type: contentType,
          mime_type: req.mimeType,
          data: req.fileBase64,
        },
        {
          type: 'text',
          text: 'Extract patient, hospital, admission, summary, and all itemized billing rows as JSON.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: EXTRACTION_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        ok: false,
        requiresManualReview: true,
        error: 'Empty response from extraction model. Please review or enter bill rows manually.',
      };
    }

    const parsed = JSON.parse(rawText) as Partial<HospitalBill>;
    if (!parsed || !Array.isArray(parsed.lineItems) || !parsed.summary || !parsed.hospital) {
      return {
        ok: false,
        requiresManualReview: true,
        error: 'Incomplete structured JSON returned. Manual verification required.',
      };
    }

    const assembled: HospitalBill = normalizeBillData({
      id: `BILL-AI-${Date.now()}`,
      fileName: req.fileName,
      fileSizeBytes: req.fileSizeBytes,
      fileType: req.mimeType,
      uploadedAt: new Date().toISOString(),
      isDemo: false,
      extractionConfidence: Number(parsed.extractionConfidence) || 70,
      patient: {
        name: parsed.patient?.name || '',
        patientId: parsed.patient?.patientId || '',
        age: parsed.patient?.age || '',
        gender: parsed.patient?.gender || '',
        admissionDate: parsed.patient?.admissionDate || '',
        dischargeDate: parsed.patient?.dischargeDate || '',
      },
      hospital: {
        name: parsed.hospital.name || '',
        address: parsed.hospital.address || '',
        billNumber: parsed.hospital.billNumber || '',
        billDate: parsed.hospital.billDate || '',
        gstNumber: parsed.hospital.gstNumber || '',
      },
      admission: {
        department: parsed.admission?.department || '',
        doctor: parsed.admission?.doctor || '',
        diagnosisOrProcedure: parsed.admission?.diagnosisOrProcedure || '',
        insuranceProvider: parsed.admission?.insuranceProvider || '',
        policyOrClaimNumber: parsed.admission?.policyOrClaimNumber || '',
      },
      summary: parsed.summary,
      lineItems: parsed.lineItems,
    });

    const validation = validateExtractedData(assembled);
    const lowConfidence = assembled.extractionConfidence < 80 || !validation.isValid;

    // Arithmetic checks remain strictly deterministic in TypeScript (auditEngine.ts)
    return {
      ok: true,
      requiresManualReview: lowConfidence,
      bill: assembled,
    };
  } catch {
    return {
      ok: false,
      requiresManualReview: true,
      error: 'Extraction failed or returned malformed JSON. Falling back to manual review.',
    };
  }
}
