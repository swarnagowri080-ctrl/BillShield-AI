export type SeverityLevel = 'high' | 'medium' | 'low';
export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type FindingStatus = 'open' | 'reviewed' | 'accepted' | 'needs_clarification';

export type BillCategory =
  | 'Registration'
  | 'Room charges'
  | 'Doctor consultation'
  | 'Nursing'
  | 'Laboratory'
  | 'Radiology'
  | 'Pharmacy'
  | 'Consumables'
  | 'Procedure'
  | 'Miscellaneous';

export type FindingCategoryTag =
  | 'duplicates'
  | 'calculation'
  | 'date_issues'
  | 'package_issues'
  | 'medicine_consumables'
  | 'tax_issues'
  | 'professional_fees'
  | 'miscellaneous';

export interface Patient {
  name: string;
  patientId: string;
  age: number | string;
  gender: string;
  admissionDate: string; // YYYY-MM-DD
  dischargeDate: string; // YYYY-MM-DD
}

export interface Hospital {
  name: string;
  address: string;
  billNumber: string;
  billDate: string; // YYYY-MM-DD
  gstNumber: string;
}

export interface Admission {
  department: string;
  doctor: string;
  diagnosisOrProcedure: string;
  insuranceProvider: string;
  policyOrClaimNumber: string;
  isPackageCase?: boolean;
  packageName?: string;
}

export interface BillSummary {
  grossAmount: number;
  discount: number;
  insuranceContribution: number;
  advancePaid: number;
  patientPayable: number;
}

export interface BillLineItem {
  id: string;
  date: string; // YYYY-MM-DD
  category: BillCategory;
  description: string;
  code: string;
  quantity: number;
  unitPrice: number;
  tax: number;
  discount: number;
  lineTotal: number;
  extractionConfidence: number; // 0 to 100
  sourcePage: number;
}

export interface HospitalBill {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: string;
  uploadedAt: string;
  isDemo: boolean;
  extractionConfidence: number; // 0 to 100
  patient: Patient;
  hospital: Hospital;
  admission: Admission;
  summary: BillSummary;
  lineItems: BillLineItem[];
}

export interface CalculationDetails {
  formula: string;
  inputs: Record<string, string | number>;
  expectedValue: number;
  actualValue: number;
  difference: number;
  contextNote: string;
  marketComparisonNote: string;
}

export interface AuditFinding {
  id: string;
  ruleId: string;
  ruleName: string;
  categoryTag: FindingCategoryTag;
  title: string;
  description: string;
  severity: SeverityLevel;
  confidence: ConfidenceLevel;
  confidenceScore: number; // 0 to 100
  affectedItemIds: string[];
  billedAmount: number;
  questionableAmount: number;
  calculation: CalculationDetails;
  evidence: string[];
  recommendedAction: string;
  questionsToAsk: string[];
  status: FindingStatus;
  userNotes: string;
}

export interface AuditRule {
  id: string;
  code: string;
  name: string;
  categoryTag: FindingCategoryTag;
  description: string;
  formulaDescription: string;
  enabled: boolean;
}

export interface AuditMetrics {
  totalBilledAmount: number;
  totalAnalyzedAmount: number;
  potentiallyQuestionableAmount: number;
  potentialEstimatedSavings: number;
  flaggedLineItemsCount: number;
  highPriorityCount: number;
  mediumPriorityCount: number;
  lowPriorityCount: number;
  extractionConfidenceScore: number;
}

export interface AuditReport {
  id: string;
  billId: string;
  title: string;
  generatedAt: string;
  bill: HospitalBill;
  findings: AuditFinding[];
  metrics: AuditMetrics;
  hideSensitiveInfo: boolean;
}

export interface ClarificationLetter {
  id: string;
  reportId: string;
  recipientHospital: string;
  recipientAddress: string;
  billNumber: string;
  billDate: string;
  subject: string;
  body: string;
  selectedFindingIds: string[];
  senderName: string;
  senderContact: string;
  updatedAt: string;
}

export interface AuditHistoryItem {
  id: string;
  reportId: string;
  title: string;
  hospitalName: string;
  billNumber: string;
  billDate: string;
  auditDate: string;
  totalAmount: number;
  flaggedAmount: number;
  findingsCount: number;
  highPriorityCount: number;
  status: 'Draft' | 'Reviewed' | 'Clarification Sent' | 'Resolved';
  reportSnapshot: AuditReport;
}

export interface UserSettings {
  currency: 'INR' | 'USD';
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'DD MMM YYYY';
  miscChargeThreshold: number;
  confidenceDisplay: 'percentage' | 'label';
  darkMode: boolean;
  hideSensitiveByDefault: boolean;
}

export interface PrototypeUser {
  name: string;
  email: string;
  role: 'Patient / Family' | 'Insurance Policyholder' | 'Patient Advocate' | 'Hospital Billing Staff' | 'Healthcare Auditor';
  signedInAt: string;
}

export type AppView =
  | 'landing'
  | 'upload'
  | 'processing'
  | 'review'
  | 'dashboard'
  | 'finding-detail'
  | 'report'
  | 'letter'
  | 'history'
  | 'privacy';
