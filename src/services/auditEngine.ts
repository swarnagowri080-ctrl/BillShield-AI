import {
  AuditFinding,
  AuditMetrics,
  AuditRule,
  BillLineItem,
  ConfidenceLevel,
  HospitalBill,
  SeverityLevel,
  UserSettings,
} from '../types/audit';
import { daysBetweenDates, parseDateToEpoch, roundCurrency } from '../utils/formatters';

const DEFAULT_CONTEXT_NOTE =
  'Local regulations, insurer contracts, hospital package terms, and clinical context can affect whether a charge is valid. Please request verification from the hospital billing team.';

const MARKET_COMPARISON_UNAVAILABLE =
  'Unavailable — no verified external tariff or clinical pricing database is connected in this prototype.';

export const AUDIT_RULES_CATALOG: AuditRule[] = [
  {
    id: 'RULE_EXACT_DUPLICATE',
    code: 'A',
    name: 'Exact Duplicate Line Item',
    categoryTag: 'duplicates',
    description: 'Identical description, service date, quantity, and line total appear more than once.',
    formulaDescription: 'count(normalize(description) + date + qty + lineTotal) > 1',
    enabled: true,
  },
  {
    id: 'RULE_NEAR_DUPLICATE',
    code: 'B',
    name: 'Near Duplicate Service',
    categoryTag: 'duplicates',
    description: 'Highly similar item descriptions and amounts appear within 1 calendar day.',
    formulaDescription: 'jaccardSimilarity(descA, descB) >= 0.72 && |dateA - dateB| <= 1 day',
    enabled: true,
  },
  {
    id: 'RULE_ARITHMETIC_MISMATCH',
    code: 'C',
    name: 'Line-Item Arithmetic Mismatch',
    categoryTag: 'calculation',
    description: 'Quantity multiplied by unit price, plus tax minus discount, does not match billed line total.',
    formulaDescription: '(quantity * unitPrice) + tax - discount == lineTotal',
    enabled: true,
  },
  {
    id: 'RULE_SUMMARY_MISMATCH',
    code: 'D',
    name: 'Bill Summary Reconciliation',
    categoryTag: 'calculation',
    description: 'Sum of extracted line-item totals does not reconcile with stated gross bill amount.',
    formulaDescription: 'sum(lineItems.lineTotal) == summary.grossAmount',
    enabled: true,
  },
  {
    id: 'RULE_SERVICE_OUTSIDE_STAY',
    code: 'E',
    name: 'Service Date Outside Hospital Stay',
    categoryTag: 'date_issues',
    description: 'A dated service appears before the admission date or after the discharge date.',
    formulaDescription: 'admissionDate <= item.date <= dischargeDate',
    enabled: true,
  },
  {
    id: 'RULE_ROOM_RENT_MISMATCH',
    code: 'F',
    name: 'Room-Rent Duration Consistency',
    categoryTag: 'date_issues',
    description: 'Billed room-rent days do not align with stay duration or include post-discharge dates.',
    formulaDescription: 'sum(roomItems.quantity) <= stayNights + 1 (and no post-discharge dates)',
    enabled: true,
  },
  {
    id: 'RULE_PACKAGE_OVERLAP',
    code: 'G',
    name: 'Potential Package Inclusion Overlap',
    categoryTag: 'package_issues',
    description: 'Items commonly bundled inside a surgical/treatment package are billed separately.',
    formulaDescription: 'hasPackageLine && item matches bundled OT/anesthesia/routine kit terms',
    enabled: true,
  },
  {
    id: 'RULE_REPEATED_PROFESSIONAL_FEE',
    code: 'H',
    name: 'Repeated Professional / Consultation Fee',
    categoryTag: 'professional_fees',
    description: 'Multiple consultation charges from the same clinician or code appear on the same date.',
    formulaDescription: 'count(consultation grouped by doctor/code + date) >= 2',
    enabled: true,
  },
  {
    id: 'RULE_UNUSUAL_MISC',
    code: 'I',
    name: 'Unusual Miscellaneous / Vague Fee',
    categoryTag: 'miscellaneous',
    description: 'A vague miscellaneous, administrative, or sundry fee exceeds the configured threshold.',
    formulaDescription: 'isVagueLabel(item) && lineTotal > settings.miscChargeThreshold',
    enabled: true,
  },
  {
    id: 'RULE_QUANTITY_ANOMALY',
    code: 'J',
    name: 'Unusually High Quantity',
    categoryTag: 'medicine_consumables',
    description: 'Item quantity is markedly higher than other items in the same category or stay length.',
    formulaDescription: 'quantity >= max(8, 2.5 * categoryMedianQty)',
    enabled: true,
  },
  {
    id: 'RULE_TAX_INCONSISTENCY',
    code: 'K',
    name: 'Tax Rate / Treatment Inconsistency',
    categoryTag: 'tax_issues',
    description: 'Items within the same category show inconsistent tax percentages or unexpected tax charges.',
    formulaDescription: 'spread(taxRate within category) > 5 percentage points',
    enabled: true,
  },
  {
    id: 'RULE_PATIENT_SHARE_MISMATCH',
    code: 'L',
    name: 'Patient Payable Share Mismatch',
    categoryTag: 'calculation',
    description: 'Final patient payable does not equal gross total minus discount, insurance, and advance.',
    formulaDescription: 'grossAmount - discount - insuranceContribution - advancePaid == patientPayable',
    enabled: true,
  },
];

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): Set<string> {
  const stopWords = new Set(['and', 'the', 'for', 'with', 'of', 'in', 'to', 'day', 'charge', 'charges', 'fee']);
  return new Set(
    normalizeText(text)
      .split(' ')
      .filter((t) => t.length > 1 && !stopWords.has(t))
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  setA.forEach((token) => {
    if (setB.has(token)) intersection += 1;
  });
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function scoreToConfidence(score: number): ConfidenceLevel {
  if (score >= 85) return 'high';
  if (score >= 65) return 'medium';
  return 'low';
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function runDeterministicAudit(
  bill: HospitalBill,
  settings: UserSettings,
  enabledRuleIds?: Set<string>
): { findings: AuditFinding[]; metrics: AuditMetrics } {
  const isRuleEnabled = (id: string) => (enabledRuleIds ? enabledRuleIds.has(id) : true);
  const findings: AuditFinding[] = [];
  let findingSeq = 1;
  const nextId = () => `FND-${String(findingSeq++).padStart(3, '0')}`;

  const items = bill.lineItems;

  // A. Exact Duplicate
  const exactDuplicatePairs = new Set<string>();
  if (isRuleEnabled('RULE_EXACT_DUPLICATE')) {
    const groups = new Map<string, BillLineItem[]>();
    for (const item of items) {
      const key = `${normalizeText(item.description)}|${item.date}|${item.quantity}|${roundCurrency(item.lineTotal)}`;
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }

    groups.forEach((group) => {
      if (group.length > 1) {
        const first = group[0];
        const totalBilled = roundCurrency(group.reduce((s, i) => s + i.lineTotal, 0));
        const questionable = roundCurrency(totalBilled - first.lineTotal);
        group.forEach((g) => exactDuplicatePairs.add(g.id));
        const avgConf = Math.round(group.reduce((s, i) => s + i.extractionConfidence, 0) / group.length);

        findings.push({
          id: nextId(),
          ruleId: 'RULE_EXACT_DUPLICATE',
          ruleName: 'Exact Duplicate Line Item',
          categoryTag: 'duplicates',
          title: `Potential duplicate charge: ${first.description}`,
          description: `This line item appears ${group.length} times on ${first.date} with identical quantity (${first.quantity}) and billed amount (${roundCurrency(first.lineTotal)}). It may be an accidental duplicate entry unless two separate units or administrations occurred.`,
          severity: 'high',
          confidence: scoreToConfidence(avgConf),
          confidenceScore: avgConf,
          affectedItemIds: group.map((g) => g.id),
          billedAmount: totalBilled,
          questionableAmount: questionable,
          calculation: {
            formula: 'Duplicate Excess = (Occurrences - 1) × Line Total',
            inputs: {
              Occurrences: group.length,
              'Unit Line Total': roundCurrency(first.lineTotal),
              'Service Date': first.date,
              'Line IDs': group.map((g) => g.id).join(', '),
            },
            expectedValue: roundCurrency(first.lineTotal),
            actualValue: totalBilled,
            difference: questionable,
            contextNote: DEFAULT_CONTEXT_NOTE,
            marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
          },
          evidence: [
            `${group.length} identical rows found for "${first.description}"`,
            `All occurrences carry date ${first.date} and code ${first.code || 'N/A'}`,
          ],
          recommendedAction:
            'Ask the billing desk to confirm whether the test or service was performed multiple times on the same date, or remove the duplicate line.',
          questionsToAsk: [
            `Can you provide separate requisition slips or lab reports for all ${group.length} instances of "${first.description}" on ${first.date}?`,
            'If only one instance was performed, can a revised bill be issued removing the duplicate entry?',
          ],
          status: 'open',
          userNotes: '',
        });
      }
    });
  }

  // B. Near Duplicate
  if (isRuleEnabled('RULE_NEAR_DUPLICATE')) {
    const matchedNear = new Set<string>();
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (exactDuplicatePairs.has(a.id) && exactDuplicatePairs.has(b.id)) continue;
        if (matchedNear.has(`${a.id}-${b.id}`)) continue;
        if (a.category === 'Doctor consultation' && b.category === 'Doctor consultation') continue; // Handled by Rule H

        const sim = jaccardSimilarity(a.description, b.description);
        const dayDiff = Math.abs(daysBetweenDates(a.date, b.date));
        const maxVal = Math.max(a.lineTotal, b.lineTotal, 1);
        const amountDiffRatio = Math.abs(a.lineTotal - b.lineTotal) / maxVal;

        if (sim >= 0.72 && dayDiff <= 1 && amountDiffRatio <= 0.15 && a.lineTotal > 0) {
          matchedNear.add(`${a.id}-${b.id}`);
          const lowerAmount = roundCurrency(Math.min(a.lineTotal, b.lineTotal));
          const combined = roundCurrency(a.lineTotal + b.lineTotal);
          const conf = Math.min(82, Math.round((a.extractionConfidence + b.extractionConfidence) / 2));

          findings.push({
            id: nextId(),
            ruleId: 'RULE_NEAR_DUPLICATE',
            ruleName: 'Near Duplicate Service',
            categoryTag: 'duplicates',
            title: `Possible near-duplicate entry: ${a.description}`,
            description: `Two similar descriptions ("${a.description}" and "${b.description}") appear within ${dayDiff} day(s) for comparable amounts. This item may require clarification to ensure the same service was not billed under two slightly different labels.`,
            severity: 'medium',
            confidence: scoreToConfidence(conf),
            confidenceScore: conf,
            affectedItemIds: [a.id, b.id],
            billedAmount: combined,
            questionableAmount: lowerAmount,
            calculation: {
              formula: 'Token Similarity ≥ 0.72 AND |Date A - Date B| ≤ 1 day',
              inputs: {
                'Similarity Score': `${Math.round(sim * 100)}%`,
                'Day Difference': dayDiff,
                'Item A Amount': roundCurrency(a.lineTotal),
                'Item B Amount': roundCurrency(b.lineTotal),
              },
              expectedValue: roundCurrency(Math.max(a.lineTotal, b.lineTotal)),
              actualValue: combined,
              difference: lowerAmount,
              contextNote: DEFAULT_CONTEXT_NOTE,
              marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
            },
            evidence: [
              `Row ${a.id}: "${a.description}" (${a.date})`,
              `Row ${b.id}: "${b.description}" (${b.date})`,
            ],
            recommendedAction:
              'Verify clinical notes to confirm whether both entries represent distinct events or an overlapping billing entry.',
            questionsToAsk: [
              `Are "${a.description}" and "${b.description}" distinct services or two descriptions for the same item?`,
            ],
            status: 'open',
            userNotes: '',
          });
        }
      }
    }
  }

  // C. Arithmetic Mismatch
  if (isRuleEnabled('RULE_ARITHMETIC_MISMATCH')) {
    for (const item of items) {
      const expected = roundCurrency(item.quantity * item.unitPrice + item.tax - item.discount);
      const actual = roundCurrency(item.lineTotal);
      const diff = roundCurrency(Math.abs(actual - expected));

      if (diff > 1) {
        const severity: SeverityLevel = diff >= 500 ? 'high' : 'medium';
        findings.push({
          id: nextId(),
          ruleId: 'RULE_ARITHMETIC_MISMATCH',
          ruleName: 'Line-Item Arithmetic Mismatch',
          categoryTag: 'calculation',
          title: `Possible calculation mismatch: ${item.description}`,
          description: `Calculated total (${item.quantity} × ${roundCurrency(item.unitPrice)} + ${roundCurrency(item.tax)} tax − ${roundCurrency(item.discount)} discount = ${expected}) differs from the billed line total (${actual}) by ${diff}.`,
          severity,
          confidence: scoreToConfidence(item.extractionConfidence),
          confidenceScore: item.extractionConfidence,
          affectedItemIds: [item.id],
          billedAmount: actual,
          questionableAmount: diff,
          calculation: {
            formula: 'Expected Line Total = (Quantity × Unit Price) + Tax − Discount',
            inputs: {
              Quantity: item.quantity,
              'Unit Price': roundCurrency(item.unitPrice),
              Tax: roundCurrency(item.tax),
              Discount: roundCurrency(item.discount),
            },
            expectedValue: expected,
            actualValue: actual,
            difference: roundCurrency(actual - expected),
            contextNote: DEFAULT_CONTEXT_NOTE,
            marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
          },
          evidence: [
            `Line ${item.id} (${item.code || 'No Code'}) billed at ${actual} vs calculated ${expected}`,
          ],
          recommendedAction:
            'Request a calculation breakdown for this line item or check if an unprinted surcharge or OCR quantity misread occurred.',
          questionsToAsk: [
            `For "${item.description}", how was the line total of ${actual} computed from ${item.quantity} units at ${item.unitPrice}?`,
          ],
          status: 'open',
          userNotes: '',
        });
      }
    }
  }

  // D. Summary Mismatch
  const lineItemsSum = roundCurrency(items.reduce((sum, item) => sum + item.lineTotal, 0));
  if (isRuleEnabled('RULE_SUMMARY_MISMATCH')) {
    const grossDiff = roundCurrency(Math.abs(bill.summary.grossAmount - lineItemsSum));
    if (grossDiff > 1) {
      findings.push({
        id: nextId(),
        ruleId: 'RULE_SUMMARY_MISMATCH',
        ruleName: 'Bill Summary Reconciliation',
        categoryTag: 'calculation',
        title: 'Possible gross total mismatch with itemized lines',
        description: `The sum of all itemized rows (${lineItemsSum}) does not reconcile with the stated gross bill amount (${roundCurrency(bill.summary.grossAmount)}).`,
        severity: 'high',
        confidence: 'high',
        confidenceScore: 92,
        affectedItemIds: [],
        billedAmount: roundCurrency(bill.summary.grossAmount),
        questionableAmount: grossDiff,
        calculation: {
          formula: 'Gross Amount = Sum(All Line Item Totals)',
          inputs: {
            'Itemized Lines Count': items.length,
            'Sum of Line Items': lineItemsSum,
            'Stated Gross Amount': roundCurrency(bill.summary.grossAmount),
          },
          expectedValue: lineItemsSum,
          actualValue: roundCurrency(bill.summary.grossAmount),
          difference: roundCurrency(bill.summary.grossAmount - lineItemsSum),
          contextNote: DEFAULT_CONTEXT_NOTE,
          marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
        },
        evidence: [
          `Sum of ${items.length} extracted items equals ${lineItemsSum}`,
          `Bill summary states gross amount of ${roundCurrency(bill.summary.grossAmount)}`,
        ],
        recommendedAction:
          'Verify whether an unprinted summary page exists or ask the hospital to reconcile the itemized total against the gross figure.',
        questionsToAsk: [
          'Are there additional pages or itemized charges not included in the breakdown that account for this difference?',
        ],
        status: 'open',
        userNotes: '',
      });
    }
  }

  // E. Service Outside Stay
  const admEpoch = parseDateToEpoch(bill.patient.admissionDate);
  const disEpoch = parseDateToEpoch(bill.patient.dischargeDate);
  if (isRuleEnabled('RULE_SERVICE_OUTSIDE_STAY') && admEpoch !== null && disEpoch !== null) {
    for (const item of items) {
      const itemEpoch = parseDateToEpoch(item.date);
      if (itemEpoch === null) continue;
      if (itemEpoch < admEpoch || itemEpoch > disEpoch) {
        const isAfter = itemEpoch > disEpoch;
        findings.push({
          id: nextId(),
          ruleId: 'RULE_SERVICE_OUTSIDE_STAY',
          ruleName: 'Service Date Outside Hospital Stay',
          categoryTag: 'date_issues',
          title: `Service dated ${isAfter ? 'after discharge' : 'before admission'}: ${item.description}`,
          description: `This charge is dated ${item.date}, which falls ${isAfter ? `after the discharge date (${bill.patient.dischargeDate})` : `before the admission date (${bill.patient.admissionDate})`}. This item may require clarification.`,
          severity: 'high',
          confidence: scoreToConfidence(item.extractionConfidence),
          confidenceScore: item.extractionConfidence,
          affectedItemIds: [item.id],
          billedAmount: roundCurrency(item.lineTotal),
          questionableAmount: roundCurrency(item.lineTotal),
          calculation: {
            formula: 'Admission Date ≤ Service Date ≤ Discharge Date',
            inputs: {
              'Admission Date': bill.patient.admissionDate,
              'Discharge Date': bill.patient.dischargeDate,
              'Billed Service Date': item.date,
            },
            expectedValue: 0,
            actualValue: roundCurrency(item.lineTotal),
            difference: roundCurrency(item.lineTotal),
            contextNote:
              'Pre-admission investigations or post-discharge follow-up diagnostics may occasionally be consolidated onto an inpatient bill. Confirm with discharge summary.',
            marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
          },
          evidence: [
            `Line ${item.id} (${item.category}) dated ${item.date}`,
            `Patient stay window: ${bill.patient.admissionDate} to ${bill.patient.dischargeDate}`,
          ],
          recommendedAction:
            'Compare this charge date against your signed discharge summary and time-stamped diagnostic or ward records.',
          questionsToAsk: [
            `Why was "${item.description}" billed for ${item.date} when the discharge date is ${bill.patient.dischargeDate}?`,
          ],
          status: 'open',
          userNotes: '',
        });
      }
    }
  }

  // F. Room-Rent Mismatch
  if (isRuleEnabled('RULE_ROOM_RENT_MISMATCH') && admEpoch !== null && disEpoch !== null) {
    const stayDays = Math.max(1, daysBetweenDates(bill.patient.admissionDate, bill.patient.dischargeDate));
    const roomItems = items.filter((item) => item.category === 'Room charges');
    const totalRoomDaysBilled = roomItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalRoomBilled = roundCurrency(roomItems.reduce((sum, item) => sum + item.lineTotal, 0));

    if (roomItems.length > 0 && totalRoomDaysBilled > stayDays) {
      const extraDays = totalRoomDaysBilled - stayDays;
      const avgDailyRate = totalRoomDaysBilled > 0 ? totalRoomBilled / totalRoomDaysBilled : 0;
      const questionable = roundCurrency(extraDays * avgDailyRate);

      findings.push({
        id: nextId(),
        ruleId: 'RULE_ROOM_RENT_MISMATCH',
        ruleName: 'Room-Rent Duration Consistency',
        categoryTag: 'date_issues',
        title: 'Room-rent days billed exceed inpatient stay nights',
        description: `Billed room quantities total ${totalRoomDaysBilled} day(s) for an admission spanning ${stayDays} night(s) (${bill.patient.admissionDate} to ${bill.patient.dischargeDate}). Depending on check-in/check-out cutoff policy, ${extraDays} extra day(s) may need clarification.`,
        severity: 'high',
        confidence: 'high',
        confidenceScore: 89,
        affectedItemIds: roomItems.map((r) => r.id),
        billedAmount: totalRoomBilled,
        questionableAmount: questionable,
        calculation: {
          formula: 'Room Days Billed vs Stay Nights (Discharge Date − Admission Date)',
          inputs: {
            'Stay Nights': stayDays,
            'Total Room Days Billed': totalRoomDaysBilled,
            'Average Room Rate': roundCurrency(avgDailyRate),
            'Excess Days': extraDays,
          },
          expectedValue: roundCurrency(stayDays * avgDailyRate),
          actualValue: totalRoomBilled,
          difference: questionable,
          contextNote:
            'Some hospitals bill an additional half-day or full-day charge if discharge occurs after a noon checkout cutoff. Verify your admission and discharge timestamps.',
          marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
        },
        evidence: roomItems.map((r) => `${r.id}: ${r.quantity} day(s) on ${r.date} — ${roundCurrency(r.lineTotal)}`),
        recommendedAction:
          'Check the hospital room billing cutoff hours and actual discharge timestamp on the discharge slip.',
        questionsToAsk: [
          `Can you confirm the exact admission and discharge timestamps and explain why ${totalRoomDaysBilled} room days were billed for a ${stayDays}-night stay?`,
        ],
        status: 'open',
        userNotes: '',
      });
    }
  }

  // G. Package Overlap
  if (isRuleEnabled('RULE_PACKAGE_OVERLAP')) {
    const packageLines = items.filter((i) => /package/i.test(i.description) || /PKG/i.test(i.code));
    const hasPackage = Boolean(bill.admission.isPackageCase) || packageLines.length > 0;
    if (hasPackage) {
      const overlapKeywords = [
        'ot sterile',
        'drape',
        'suture',
        'standard ot',
        'anesthesia equipment',
        'intra-op monitoring',
        'package item',
        'routine nursing',
        'ot charges',
      ];
      const overlappingItems = items.filter((item) => {
        if (packageLines.some((p) => p.id === item.id)) return false;
        const lower = item.description.toLowerCase();
        return overlapKeywords.some((kw) => lower.includes(kw));
      });

      if (overlappingItems.length > 0) {
        const questionable = roundCurrency(overlappingItems.reduce((s, i) => s + i.lineTotal, 0));
        findings.push({
          id: nextId(),
          ruleId: 'RULE_PACKAGE_OVERLAP',
          ruleName: 'Potential Package Inclusion Overlap',
          categoryTag: 'package_issues',
          title: 'Items billed separately that may be part of the surgical package',
          description: `This admission references a treatment package${bill.admission.packageName ? ` (${bill.admission.packageName})` : ''}, yet ${overlappingItems.length} theatre/consumable/monitoring item(s) were billed separately. These items may require clarification against the signed package estimate.`,
          severity: 'medium',
          confidence: 'medium',
          confidenceScore: 78,
          affectedItemIds: [...packageLines.map((p) => p.id), ...overlappingItems.map((o) => o.id)],
          billedAmount: questionable,
          questionableAmount: questionable,
          calculation: {
            formula: 'Sum of Separate OT / Anesthesia / Routine Consumable Items in a Package Case',
            inputs: {
              'Package Reference': bill.admission.packageName || packageLines[0]?.description || 'Surgical Package',
              'Separate Potentially Overlapping Rows': overlappingItems.length,
            },
            expectedValue: 0,
            actualValue: questionable,
            difference: questionable,
            contextNote:
              'Package exclusions vary widely across hospitals and insurers (e.g. high-end implants or complications are often excluded, while routine drapes and monitoring are typically bundled).',
            marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
          },
          evidence: overlappingItems.map(
            (o) => `${o.id}: "${o.description}" billed separately at ${roundCurrency(o.lineTotal)}`
          ),
          recommendedAction:
            'Request the itemized package inclusion/exclusion sheet signed at admission and compare these separate lines.',
          questionsToAsk: [
            'Could you provide the written inclusion/exclusion list for the surgical package and confirm why these OT and anesthesia items were billed separately?',
          ],
          status: 'open',
          userNotes: '',
        });
      }
    }
  }

  // H. Repeated Professional Fee
  if (isRuleEnabled('RULE_REPEATED_PROFESSIONAL_FEE')) {
    const consultItems = items.filter((i) => i.category === 'Doctor consultation');
    const groupedConsults = new Map<string, BillLineItem[]>();

    for (const item of consultItems) {
      const doctorMatch = item.description.match(/dr\.?\s+[a-z.\s]+/i);
      const actorKey = doctorMatch ? normalizeText(doctorMatch[0]) : normalizeText(item.code || item.description);
      const key = `${actorKey}|${item.date}`;
      const list = groupedConsults.get(key) ?? [];
      list.push(item);
      groupedConsults.set(key, list);
    }

    groupedConsults.forEach((group) => {
      if (group.length >= 2) {
        const total = roundCurrency(group.reduce((s, i) => s + i.lineTotal, 0));
        const expectedSingle = roundCurrency(group[0].lineTotal);
        const questionable = roundCurrency(total - expectedSingle);
        findings.push({
          id: nextId(),
          ruleId: 'RULE_REPEATED_PROFESSIONAL_FEE',
          ruleName: 'Repeated Professional / Consultation Fee',
          categoryTag: 'professional_fees',
          title: `Repeated consultation fees on ${group[0].date}`,
          description: `${group.length} consultation fees linked to the same specialist/code appear on ${group[0].date} totaling ${total}. Multiple same-day visits may occur for critical care, or may represent duplicate posting.`,
          severity: group.length >= 3 ? 'high' : 'medium',
          confidence: 'medium',
          confidenceScore: 81,
          affectedItemIds: group.map((g) => g.id),
          billedAmount: total,
          questionableAmount: questionable,
          calculation: {
            formula: 'Same-Day Consultation Excess = Sum(Same-Day Visits) − Single Daily Visit Rate',
            inputs: {
              'Service Date': group[0].date,
              'Visits Billed': group.length,
              'Total Billed': total,
            },
            expectedValue: expectedSingle,
            actualValue: total,
            difference: questionable,
            contextNote:
              'Multiple specialist rounds in a single day can be clinically necessary post-operatively, or capped under hospital/insurer IPD rules (e.g., max 1–2 visits per day).',
            marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
          },
          evidence: group.map((g) => `${g.id}: "${g.description}" — ${roundCurrency(g.lineTotal)}`),
          recommendedAction:
            'Request clinical progress notes showing separate documented visits, or confirm whether a daily visit cap applies.',
          questionsToAsk: [
            `Were ${group.length} separate documented rounds conducted on ${group[0].date}, and does hospital policy cap routine daily attending visits?`,
          ],
          status: 'open',
          userNotes: '',
        });
      }
    });
  }

  // I. Unusual Miscellaneous Charge
  if (isRuleEnabled('RULE_UNUSUAL_MISC')) {
    const threshold = Math.max(0, settings.miscChargeThreshold || 1500);
    const vaguePattern = /\b(misc|miscellaneous|service charge|other charges?|sundry|handling|admin(?:istrative)?)\b/i;

    for (const item of items) {
      if (
        (item.category === 'Miscellaneous' || vaguePattern.test(item.description)) &&
        item.lineTotal > threshold
      ) {
        findings.push({
          id: nextId(),
          ruleId: 'RULE_UNUSUAL_MISC',
          ruleName: 'Unusual Miscellaneous / Vague Fee',
          categoryTag: 'miscellaneous',
          title: `Unexplained miscellaneous charge: ${item.description}`,
          description: `A non-specific charge of ${roundCurrency(item.lineTotal)} exceeds your review threshold (${threshold}) without itemized underlying goods or services. Could not verify from the uploaded document.`,
          severity: item.lineTotal >= threshold * 3 ? 'high' : 'medium',
          confidence: 'high',
          confidenceScore: 90,
          affectedItemIds: [item.id],
          billedAmount: roundCurrency(item.lineTotal),
          questionableAmount: roundCurrency(item.lineTotal),
          calculation: {
            formula: 'Vague Description AND Line Total > Configured Threshold',
            inputs: {
              'Billed Amount': roundCurrency(item.lineTotal),
              'Configured Threshold': threshold,
              'Excess Over Threshold': roundCurrency(item.lineTotal - threshold),
            },
            expectedValue: 0,
            actualValue: roundCurrency(item.lineTotal),
            difference: roundCurrency(item.lineTotal),
            contextNote: DEFAULT_CONTEXT_NOTE,
            marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
          },
          evidence: [`Line ${item.id}: "${item.description}" billed as a lump sum of ${roundCurrency(item.lineTotal)}`],
          recommendedAction:
            'Ask for a fully itemized breakdown of every sub-item included inside this miscellaneous charge.',
          questionsToAsk: [
            `Can you provide an itemized sub-ledger for "${item.description}" (${roundCurrency(item.lineTotal)}) showing exact items, quantities, and unit prices?`,
          ],
          status: 'open',
          userNotes: '',
        });
      }
    }
  }

  // J. Quantity Anomaly
  if (isRuleEnabled('RULE_QUANTITY_ANOMALY')) {
    const byCategory = new Map<string, BillLineItem[]>();
    for (const item of items) {
      if (item.category === 'Room charges') continue;
      const list = byCategory.get(item.category) ?? [];
      list.push(item);
      byCategory.set(item.category, list);
    }

    byCategory.forEach((catItems, category) => {
      if (catItems.length < 2) return;
      const med = median(catItems.map((c) => c.quantity));
      const stayDays = Math.max(1, daysBetweenDates(bill.patient.admissionDate, bill.patient.dischargeDate));

      for (const item of catItems) {
        if (item.quantity >= Math.max(8, med * 3, stayDays * 3)) {
          const expectedTypical = Math.max(1, Math.round(med));
          const questionable = roundCurrency((item.quantity - expectedTypical) * item.unitPrice);
          findings.push({
            id: nextId(),
            ruleId: 'RULE_QUANTITY_ANOMALY',
            ruleName: 'Unusually High Quantity',
            categoryTag: 'medicine_consumables',
            title: `High quantity billed in ${category}: ${item.description}`,
            description: `Quantity of ${item.quantity} units is notably higher than the median quantity (${med}) for other ${category.toLowerCase()} entries on this bill. This item may require verification against nursing administration charts.`,
            severity: 'low',
            confidence: 'low',
            confidenceScore: 68,
            affectedItemIds: [item.id],
            billedAmount: roundCurrency(item.lineTotal),
            questionableAmount: questionable,
            calculation: {
              formula: 'Billed Quantity ≥ max(8, 3 × Category Median, 3 × Stay Days)',
              inputs: {
                'Billed Quantity': item.quantity,
                'Category Median Qty': med,
                'Stay Days': stayDays,
              },
              expectedValue: roundCurrency(expectedTypical * item.unitPrice),
              actualValue: roundCurrency(item.lineTotal),
              difference: questionable,
              contextNote:
                'Multi-dose vials, frequent dressings, or ICU consumables can legitimately require high quantities. Verify against nursing records.',
              marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
            },
            evidence: [`Line ${item.id} records quantity ${item.quantity} vs category median ${med}`],
            recommendedAction: 'Cross-check dispensed pharmacy/consumable quantity against nursing administration logs.',
            questionsToAsk: [
              `Can you share the pharmacy issue slip or nursing chart confirming ${item.quantity} units of "${item.description}" were utilized?`,
            ],
            status: 'open',
            userNotes: '',
          });
        }
      }
    });
  }

  // K. Tax Inconsistency
  if (isRuleEnabled('RULE_TAX_INCONSISTENCY')) {
    const byCatTax = new Map<string, { item: BillLineItem; rate: number }[]>();
    for (const item of items) {
      const base = roundCurrency(item.quantity * item.unitPrice - item.discount);
      if (base <= 0) continue;
      const rate = roundCurrency((item.tax / base) * 100);
      const list = byCatTax.get(item.category) ?? [];
      list.push({ item, rate });
      byCatTax.set(item.category, list);
    }

    byCatTax.forEach((entries, category) => {
      if (entries.length < 2) return;
      const rates = entries.map((e) => e.rate);
      const minRate = Math.min(...rates);
      const maxRate = Math.max(...rates);

      if (maxRate - minRate > 5 && maxRate > 0) {
        const highestEntry = entries.reduce((prev, curr) => (curr.rate > prev.rate ? curr : prev));
        const base = roundCurrency(
          highestEntry.item.quantity * highestEntry.item.unitPrice - highestEntry.item.discount
        );
        const expectedTaxAtMin = roundCurrency((base * minRate) / 100);
        const questionable = roundCurrency(highestEntry.item.tax - expectedTaxAtMin);

        findings.push({
          id: nextId(),
          ruleId: 'RULE_TAX_INCONSISTENCY',
          ruleName: 'Tax Rate / Treatment Inconsistency',
          categoryTag: 'tax_issues',
          title: `Inconsistent tax rate applied in ${category}`,
          description: `Items within ${category} show tax rates ranging from ${minRate}% to ${maxRate}%. "${highestEntry.item.description}" carries ${maxRate}% tax (${roundCurrency(highestEntry.item.tax)}), whereas similar items in this category carry ${minRate}%.`,
          severity: 'low',
          confidence: 'medium',
          confidenceScore: 76,
          affectedItemIds: entries.map((e) => e.item.id),
          billedAmount: roundCurrency(highestEntry.item.lineTotal),
          questionableAmount: questionable,
          calculation: {
            formula: 'Tax Rate Variance = (Item Tax / Taxable Base) − Minimum Category Tax Rate',
            inputs: {
              Category: category,
              'Observed Min Tax Rate': `${minRate}%`,
              'Observed Max Tax Rate': `${maxRate}%`,
              'Tax Billed on Flagged Row': roundCurrency(highestEntry.item.tax),
            },
            expectedValue: expectedTaxAtMin,
            actualValue: roundCurrency(highestEntry.item.tax),
            difference: questionable,
            contextNote:
              'Different HSN/SAC codes (e.g., medical devices vs essential medicines) legitimately carry different GST slabs (0%, 5%, 12%, 18%). Verify the HSN code.',
            marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
          },
          evidence: entries.map(
            (e) => `${e.item.id}: "${e.item.description}" — Tax ${roundCurrency(e.item.tax)} (${e.rate}%)`
          ),
          recommendedAction:
            'Request the HSN/SAC tax classification for items taxed at the higher rate to confirm eligibility.',
          questionsToAsk: [
            `What HSN/SAC code applies to "${highestEntry.item.description}" to justify ${maxRate}% tax compared with ${minRate}% on other ${category.toLowerCase()} items?`,
          ],
          status: 'open',
          userNotes: '',
        });
      }
    });
  }

  // L. Patient-Share Mismatch
  if (isRuleEnabled('RULE_PATIENT_SHARE_MISMATCH')) {
    const s = bill.summary;
    const expectedPayable = roundCurrency(
      s.grossAmount - s.discount - s.insuranceContribution - s.advancePaid
    );
    const actualPayable = roundCurrency(s.patientPayable);
    const diff = roundCurrency(Math.abs(actualPayable - expectedPayable));

    if (diff > 1) {
      findings.push({
        id: nextId(),
        ruleId: 'RULE_PATIENT_SHARE_MISMATCH',
        ruleName: 'Patient Payable Share Mismatch',
        categoryTag: 'calculation',
        title: 'Final patient payable amount does not reconcile with deductions',
        description: `Subtracting discounts (${roundCurrency(s.discount)}), insurance contribution (${roundCurrency(s.insuranceContribution)}), and advance paid (${roundCurrency(s.advancePaid)}) from the gross bill (${roundCurrency(s.grossAmount)}) yields ${expectedPayable}, but the bill lists patient payable as ${actualPayable}.`,
        severity: 'high',
        confidence: 'high',
        confidenceScore: 95,
        affectedItemIds: [],
        billedAmount: actualPayable,
        questionableAmount: diff,
        calculation: {
          formula: 'Expected Patient Payable = Gross − Discount − Insurance Contribution − Advance Paid',
          inputs: {
            'Gross Amount': roundCurrency(s.grossAmount),
            Discount: roundCurrency(s.discount),
            'Insurance Contribution': roundCurrency(s.insuranceContribution),
            'Advance Paid': roundCurrency(s.advancePaid),
          },
          expectedValue: expectedPayable,
          actualValue: actualPayable,
          difference: roundCurrency(actualPayable - expectedPayable),
          contextNote:
            'Non-payable deductions or copay adjustments from the insurer TPA can affect final patient liability. Confirm whether an unrecorded copay or rejected deduction explains the difference.',
          marketComparisonNote: MARKET_COMPARISON_UNAVAILABLE,
        },
        evidence: [
          `Formula result: ${expectedPayable} vs Stated Patient Payable: ${actualPayable}`,
          `Unexplained variance: ${roundCurrency(actualPayable - expectedPayable)}`,
        ],
        recommendedAction:
          'Request a final settlement reconciliation sheet showing insurer-approved amount, deductions, and advance receipts.',
        questionsToAsk: [
          `Why is the final patient payable ${actualPayable} instead of ${expectedPayable} after deducting discount, insurance approval, and advance payment?`,
        ],
        status: 'open',
        userNotes: '',
      });
    }
  }

  // Compute aggregate metrics cleanly (avoid double-counting overlapping questionable amounts per line item where helpful, while preserving transparent sum)
  const flaggedItemIdSet = new Set<string>();
  const maxQuestionablePerItem = new Map<string, number>();
  let unlinkedQuestionable = 0;

  for (const f of findings) {
    if (f.affectedItemIds.length === 0) {
      unlinkedQuestionable += f.questionableAmount;
    } else {
      f.affectedItemIds.forEach((id) => flaggedItemIdSet.add(id));
      // Attribute questionable amount to first/primary affected item to avoid over-inflating when two rules hit same item
      const primaryId = f.affectedItemIds[0];
      const current = maxQuestionablePerItem.get(primaryId) ?? 0;
      if (f.questionableAmount > current) {
        maxQuestionablePerItem.set(primaryId, f.questionableAmount);
      }
    }
  }

  let linkedQuestionable = 0;
  maxQuestionablePerItem.forEach((val) => {
    linkedQuestionable += val;
  });

  const potentiallyQuestionableAmount = roundCurrency(
    Math.min(bill.summary.grossAmount, linkedQuestionable + unlinkedQuestionable)
  );
  // Conservative estimate: 75% to 100% range shown as midpoint/estimate, never guaranteed
  const potentialEstimatedSavings = roundCurrency(potentiallyQuestionableAmount * 0.8);

  const metrics: AuditMetrics = {
    totalBilledAmount: roundCurrency(bill.summary.grossAmount),
    totalAnalyzedAmount: lineItemsSum,
    potentiallyQuestionableAmount,
    potentialEstimatedSavings,
    flaggedLineItemsCount: flaggedItemIdSet.size,
    highPriorityCount: findings.filter((f) => f.severity === 'high').length,
    mediumPriorityCount: findings.filter((f) => f.severity === 'medium').length,
    lowPriorityCount: findings.filter((f) => f.severity === 'low').length,
    extractionConfidenceScore: bill.extractionConfidence,
  };

  return { findings, metrics };
}
