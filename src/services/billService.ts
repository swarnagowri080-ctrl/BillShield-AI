import { createDemoBill } from '../data/demoBill';
import {
  AuditFinding,
  AuditReport,
  BillLineItem,
  ClarificationLetter,
  HospitalBill,
  UserSettings,
} from '../types/audit';
import { formatCurrency, formatDate, roundCurrency, sanitizeText } from '../utils/formatters';
import { runDeterministicAudit } from './auditEngine';

export interface ExtractionValidationResult {
  isValid: boolean;
  warnings: string[];
  errors: string[];
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file from your device.'));
    reader.readAsDataURL(blob);
  });
}

async function compressImageIfNeeded(file: File): Promise<{ base64: string; mimeType: 'image/jpeg' | 'image/png' }> {
  const targetMime: 'image/jpeg' | 'image/png' =
    file.type === 'image/png' || /\.png$/i.test(file.name) ? 'image/png' : 'image/jpeg';

  // Only downscale large camera images (> 1 MB) so upload stays fast and sharp
  if (file.size <= 1_000_000) {
    return { base64: await blobToBase64(file), mimeType: targetMime };
  }

  try {
    const bitmapUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = bitmapUrl;
    });
    URL.revokeObjectURL(bitmapUrl);

    const maxEdge = 1800;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { base64: await blobToBase64(file), mimeType: targetMime };
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const compressedBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86)
    );
    if (compressedBlob && compressedBlob.size < file.size) {
      return { base64: await blobToBase64(compressedBlob), mimeType: 'image/jpeg' };
    }
  } catch {
    // Fall back to original bytes if canvas encoding is unavailable
  }

  return { base64: await blobToBase64(file), mimeType: targetMime };
}

function resolveMimeType(file: File): 'application/pdf' | 'image/jpeg' | 'image/png' {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    return 'application/pdf';
  }
  if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
    return 'image/png';
  }
  return 'image/jpeg';
}

export async function extractBillData(
  file: File,
  onProgress?: (stepIndex: number, percent: number) => void,
  explicitUserConsent = true
): Promise<HospitalBill> {
  onProgress?.(0, 16);
  const rawMime = resolveMimeType(file);
  const prepared =
    rawMime === 'application/pdf'
      ? { base64: await blobToBase64(file), mimeType: rawMime }
      : await compressImageIfNeeded(file);

  onProgress?.(1, 34);

  let currentPct = 34;
  const progressTimer = window.setInterval(() => {
    currentPct = Math.min(58, currentPct + 6);
    onProgress?.(currentPct >= 46 ? 2 : 1, currentPct);
  }, 550);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 50000);

  try {
    const response = await fetch('/api/extract-bill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        fileBase64: prepared.base64,
        mimeType: prepared.mimeType,
        fileName: sanitizeText(file.name) || 'Uploaded_Hospital_Bill',
        fileSizeBytes: file.size,
        explicitUserConsent,
      }),
    });

    onProgress?.(2, 62);

    const rawBody = await response.text();
    let payload: { ok?: boolean; bill?: HospitalBill; error?: string } | null = null;
    try {
      payload = rawBody ? (JSON.parse(rawBody) as { ok?: boolean; bill?: HospitalBill; error?: string }) : null;
    } catch {
      payload = null;
    }

    if (!response.ok || !payload?.ok || !payload.bill) {
      if (payload?.error) {
        throw new Error(payload.error);
      }
      if (response.status === 413) {
        throw new Error('The uploaded file is too large for the server proxy. Please upload a smaller PDF or image.');
      }
      if (response.status === 502 || response.status === 503 || response.status === 504) {
        throw new Error(
          `The extraction service is temporarily busy (HTTP ${response.status}). Please click Retry or try again in a few seconds.`
        );
      }
      throw new Error(
        `Could not process the uploaded file (HTTP ${response.status || 'network error'}). Please try again.`
      );
    }

    return normalizeBillData(payload.bill);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The upload took too long to analyze. Please try a smaller PDF or a clearer photo.');
    }
    throw err;
  } finally {
    window.clearInterval(progressTimer);
    window.clearTimeout(timeoutId);
  }
}

export function normalizeBillData(raw: HospitalBill): HospitalBill {
  const normalizedItems: BillLineItem[] = raw.lineItems.map((item, idx) => ({
    ...item,
    id: item.id || `LI-${String(idx + 1).padStart(3, '0')}`,
    description: sanitizeText(item.description),
    code: sanitizeText(item.code),
    quantity: Number.isFinite(Number(item.quantity)) ? Math.max(0, Number(item.quantity)) : 0,
    unitPrice: roundCurrency(Number(item.unitPrice) || 0),
    tax: roundCurrency(Number(item.tax) || 0),
    discount: roundCurrency(Number(item.discount) || 0),
    lineTotal: roundCurrency(Number(item.lineTotal) || 0),
    extractionConfidence: Math.min(100, Math.max(0, Math.round(Number(item.extractionConfidence) || 85))),
    sourcePage: Math.max(1, Math.round(Number(item.sourcePage) || 1)),
  }));

  return {
    ...raw,
    patient: {
      ...raw.patient,
      name: sanitizeText(raw.patient.name),
      patientId: sanitizeText(raw.patient.patientId),
      gender: sanitizeText(raw.patient.gender),
    },
    hospital: {
      ...raw.hospital,
      name: sanitizeText(raw.hospital.name),
      address: sanitizeText(raw.hospital.address),
      billNumber: sanitizeText(raw.hospital.billNumber),
      gstNumber: sanitizeText(raw.hospital.gstNumber),
    },
    admission: {
      ...raw.admission,
      department: sanitizeText(raw.admission.department),
      doctor: sanitizeText(raw.admission.doctor),
      diagnosisOrProcedure: sanitizeText(raw.admission.diagnosisOrProcedure),
      insuranceProvider: sanitizeText(raw.admission.insuranceProvider),
      policyOrClaimNumber: sanitizeText(raw.admission.policyOrClaimNumber),
    },
    summary: {
      grossAmount: roundCurrency(Number(raw.summary.grossAmount) || 0),
      discount: roundCurrency(Number(raw.summary.discount) || 0),
      insuranceContribution: roundCurrency(Number(raw.summary.insuranceContribution) || 0),
      advancePaid: roundCurrency(Number(raw.summary.advancePaid) || 0),
      patientPayable: roundCurrency(Number(raw.summary.patientPayable) || 0),
    },
    lineItems: normalizedItems,
  };
}

export function validateExtractedData(bill: HospitalBill): ExtractionValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (bill.lineItems.length === 0) {
    errors.push('At least one itemized charge row is required to run an audit.');
  }

  if (!bill.hospital.name.trim()) {
    warnings.push('Hospital name was not printed clearly on the document.');
  }
  if (!bill.patient.admissionDate || !bill.patient.dischargeDate) {
    warnings.push(
      'Admission or discharge date was not found on the document; stay-duration checks will be skipped.'
    );
  } else if (bill.patient.dischargeDate < bill.patient.admissionDate) {
    warnings.push(
      'Extracted discharge date appears earlier than admission date; date-boundary checks should be interpreted carefully.'
    );
  }

  const lowConfidenceRows = bill.lineItems.filter((item) => item.extractionConfidence < 85);
  if (lowConfidenceRows.length > 0) {
    warnings.push(
      `${lowConfidenceRows.length} line item(s) have extraction confidence below 85%. Please verify quantities and amounts against your document.`
    );
  }

  return {
    isValid: errors.length === 0,
    warnings,
    errors,
  };
}

export async function runAuditRules(
  bill: HospitalBill,
  settings: UserSettings,
  onProgress?: (stepIndex: number, percent: number) => void
): Promise<AuditReport> {
  if (onProgress) {
    onProgress(3, 72);
    await new Promise((r) => setTimeout(r, 280));
    onProgress(4, 88);
    await new Promise((r) => setTimeout(r, 300));
    onProgress(5, 100);
    await new Promise((r) => setTimeout(r, 220));
  }

  const normalized = normalizeBillData(bill);
  const { findings, metrics } = runDeterministicAudit(normalized, settings);

  return {
    id: `RPT-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
    billId: normalized.id,
    title: `${normalized.hospital.name} — Forensic Review`,
    generatedAt: new Date().toISOString(),
    bill: normalized,
    findings,
    metrics,
    hideSensitiveInfo: settings.hideSensitiveByDefault,
  };
}

export function explainFinding(finding: AuditFinding, bill: HospitalBill, settings: UserSettings): string {
  const affectedLines = bill.lineItems.filter((li) => finding.affectedItemIds.includes(li.id));
  const lineSummary =
    affectedLines.length > 0
      ? affectedLines
          .map(
            (li) =>
              `- ${li.date} | ${li.description} (Qty ${li.quantity} × ${formatCurrency(li.unitPrice, settings.currency)} = ${formatCurrency(li.lineTotal, settings.currency)})`
          )
          .join('\n')
      : 'Summary-level reconciliation check.';

  return `${finding.title}\n\n${finding.description}\n\nAffected Items:\n${lineSummary}\n\nFormula: ${finding.calculation.formula}\nContext: ${finding.calculation.contextNote}`;
}

export function generateClarificationLetter(
  report: AuditReport,
  selectedFindingIds: string[],
  senderName: string,
  senderContact: string,
  settings: UserSettings
): ClarificationLetter {
  const { bill, findings } = report;
  const chosen = findings.filter((f) => selectedFindingIds.includes(f.id));
  const todayFormatted = formatDate(new Date().toISOString().slice(0, 10), settings.dateFormat);
  const billDateFormatted = formatDate(bill.hospital.billDate, settings.dateFormat);
  const admFormatted = formatDate(bill.patient.admissionDate, settings.dateFormat);
  const disFormatted = formatDate(bill.patient.dischargeDate, settings.dateFormat);

  const findingsBulletBlock =
    chosen.length > 0
      ? chosen
          .map((f, index) => {
            const qText = f.questionsToAsk[0]
              ? `\n   Clarification requested: ${f.questionsToAsk[0]}`
              : '';
            return `${index + 1}. ${f.title} (Rule ${f.ruleId.replace('RULE_', '')} — Amount requiring review: ${formatCurrency(f.questionableAmount, settings.currency)})\n   Observation: ${f.description}${qText}`;
          })
          .join('\n\n')
      : '1. General itemized bill reconciliation and supporting voucher verification.';

  const safeSenderName = senderName.trim() || '[Your Full Name / Authorized Representative]';
  const safeSenderContact = senderContact.trim() || '[Your Phone Number / Email Address]';

  const body = `Date: ${todayFormatted}

To,
The Billing Department & Medical Records Officer
${bill.hospital.name}
${bill.hospital.address}

Subject: Request for Itemized Clarification on Inpatient Bill No. ${bill.hospital.billNumber} (Bill Date: ${billDateFormatted})

Dear Billing Team,

I am writing to respectfully request a line-by-line billing clarification regarding inpatient bill ${bill.hospital.billNumber}, issued on ${billDateFormatted} for admission period ${admFormatted} to ${disFormatted} (Patient Reference: ${report.hideSensitiveInfo ? 'UHID-•••• (Masked)' : bill.patient.patientId}, Claim/Policy Ref: ${report.hideSensitiveInfo ? '•••• (Masked)' : bill.admission.policyOrClaimNumber || 'N/A'}).

Please note that this request is made purely for transparent verification and reconciliation of charges, and is not an allegation of misconduct. Upon reviewing the itemized statement, the following items appear to require clarification or supporting documentation:

${findingsBulletBlock}

To help me reconcile this bill (and coordinate accurately with the health insurance provider, if applicable), could you kindly provide:
1. Written itemized explanations for each point listed above, including signed package inclusion/exclusion terms if applicable.
2. Supporting requisition slips, nursing administration charts, or diagnostic timestamps where dates or quantities appear duplicated or post-discharge.
3. A revised itemized bill and settlement statement should any adjustment be warranted after your internal verification.

Thank you for your time and assistance in reviewing these items. I would appreciate a written response or revised statement at your earliest convenience.

Sincerely,

${safeSenderName}
${safeSenderContact}
Authorized Representative / Policyholder`;

  return {
    id: `LTR-${Date.now()}`,
    reportId: report.id,
    recipientHospital: bill.hospital.name,
    recipientAddress: bill.hospital.address,
    billNumber: bill.hospital.billNumber,
    billDate: bill.hospital.billDate,
    subject: `Request for Itemized Clarification — Bill No. ${bill.hospital.billNumber}`,
    body,
    selectedFindingIds: chosen.map((c) => c.id),
    senderName: safeSenderName,
    senderContact: safeSenderContact,
    updatedAt: new Date().toISOString(),
  };
}
