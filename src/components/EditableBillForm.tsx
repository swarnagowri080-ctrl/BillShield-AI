import React from 'react';
import { Lock } from 'lucide-react';
import { HospitalBill, UserSettings } from '../types/audit';
import { formatCurrency, formatDate } from '../utils/formatters';

interface EditableBillFormProps {
  bill: HospitalBill;
  settings: UserSettings;
  onChange: (updated: HospitalBill) => void;
}

const inputClass =
  'mt-1 w-full rounded-lg border border-[#E9DDE0] bg-white px-3 py-2 text-sm text-[#30232A] focus:border-[#800020] focus:outline-none dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F6EFF1]';
const labelClass = 'block text-xs font-medium text-[#786B70] dark:text-[#B9A7AD]';
const readOnlyValueClass =
  'mt-1 rounded-lg border border-[#E9DDE0] bg-[#FAF7F2] px-3 py-2 text-sm text-[#30232A] dark:border-[#3D202A] dark:bg-[#160C10] dark:text-[#F6EFF1]';

export const EditableBillForm: React.FC<EditableBillFormProps> = ({
  bill,
  settings,
  onChange,
}) => {
  const updateAdmission = (field: keyof HospitalBill['admission'], value: string | boolean) => {
    onChange({
      ...bill,
      admission: { ...bill.admission, [field]: value },
    });
  };

  const updateSummary = (field: keyof HospitalBill['summary'], value: string) => {
    const parsed = parseFloat(value);
    onChange({
      ...bill,
      summary: {
        ...bill.summary,
        [field]: Number.isFinite(parsed) ? parsed : 0,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Patient Details (Locked / Read-Only from Document) */}
        <section className="rounded-xl border border-[#E9DDE0] bg-white p-5 sm:p-6 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              Patient Details
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#786B70] dark:text-[#B9A7AD]">
              <Lock className="h-3.5 w-3.5 text-[#800020] dark:text-[#F4A7BB]" aria-hidden="true" />
              <span>Extracted as printed · Read-only</span>
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className={labelClass}>Patient Name</dt>
              <dd className={`${readOnlyValueClass} font-medium`}>
                {bill.patient.name || 'Not printed on document'}
              </dd>
            </div>
            <div>
              <dt className={labelClass}>Patient ID / UHID</dt>
              <dd className={`${readOnlyValueClass} font-mono`}>
                {bill.patient.patientId || '—'}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className={labelClass}>Age</dt>
                <dd className={`${readOnlyValueClass} tabular-nums`}>
                  {bill.patient.age !== '' && bill.patient.age !== undefined ? String(bill.patient.age) : '—'}
                </dd>
              </div>
              <div>
                <dt className={labelClass}>Gender</dt>
                <dd className={readOnlyValueClass}>
                  {bill.patient.gender || '—'}
                </dd>
              </div>
            </div>
            <div>
              <dt className={labelClass}>Admission Date</dt>
              <dd className={`${readOnlyValueClass} font-mono tabular-nums`}>
                {bill.patient.admissionDate
                  ? formatDate(bill.patient.admissionDate, settings.dateFormat)
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className={labelClass}>Discharge Date</dt>
              <dd className={`${readOnlyValueClass} font-mono tabular-nums`}>
                {bill.patient.dischargeDate
                  ? formatDate(bill.patient.dischargeDate, settings.dateFormat)
                  : '—'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Hospital Details (Locked / Read-Only from Document) */}
        <section className="rounded-xl border border-[#E9DDE0] bg-white p-5 sm:p-6 shadow-xs dark:border-[#3D202A] dark:bg-[#221118]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#5C1028] dark:text-[#F8E9ED]">
              Hospital Details
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#786B70] dark:text-[#B9A7AD]">
              <Lock className="h-3.5 w-3.5 text-[#800020] dark:text-[#F4A7BB]" aria-hidden="true" />
              <span>Extracted as printed · Read-only</span>
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className={labelClass}>Hospital Name</dt>
              <dd className={`${readOnlyValueClass} font-medium`}>
                {bill.hospital.name || 'Not printed on document'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className={labelClass}>Address</dt>
              <dd className={readOnlyValueClass}>
                {bill.hospital.address || '—'}
              </dd>
            </div>
            <div>
              <dt className={labelClass}>Bill Number</dt>
              <dd className={`${readOnlyValueClass} font-mono`}>
                {bill.hospital.billNumber || '—'}
              </dd>
            </div>
            <div>
              <dt className={labelClass}>Bill Date</dt>
              <dd className={`${readOnlyValueClass} font-mono tabular-nums`}>
                {bill.hospital.billDate
                  ? formatDate(bill.hospital.billDate, settings.dateFormat)
                  : '—'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className={labelClass}>GST / Tax Identifier (if present)</dt>
              <dd className={`${readOnlyValueClass} font-mono`}>
                {bill.hospital.gstNumber || '—'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Treatment Details */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Treatment &amp; Coverage Details
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="department" className={labelClass}>
                Department
              </label>
              <input
                id="department"
                type="text"
                value={bill.admission.department}
                onChange={(e) => updateAdmission('department', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="doctor" className={labelClass}>
                Attending Doctor
              </label>
              <input
                id="doctor"
                type="text"
                value={bill.admission.doctor}
                onChange={(e) => updateAdmission('doctor', e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="diagnosis" className={labelClass}>
                Diagnosis or Procedure
              </label>
              <input
                id="diagnosis"
                type="text"
                value={bill.admission.diagnosisOrProcedure}
                onChange={(e) => updateAdmission('diagnosisOrProcedure', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="insurance-provider" className={labelClass}>
                Insurance Provider
              </label>
              <input
                id="insurance-provider"
                type="text"
                value={bill.admission.insuranceProvider}
                onChange={(e) => updateAdmission('insuranceProvider', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="policy-number" className={labelClass}>
                Policy or Claim Number
              </label>
              <input
                id="policy-number"
                type="text"
                value={bill.admission.policyOrClaimNumber}
                onChange={(e) => updateAdmission('policyOrClaimNumber', e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(bill.admission.isPackageCase)}
                  onChange={(e) => updateAdmission('isPackageCase', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-700"
                />
                <span>Billed under a fixed treatment/surgical package</span>
              </label>
            </div>
          </div>
        </section>

        {/* Billing Summary */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Billing Summary ({settings.currency})
            </h2>
            <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              Line Items Sum: {formatCurrency(bill.lineItems.reduce((s, i) => s + i.lineTotal, 0), settings.currency)}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="gross-amount" className={labelClass}>
                Gross Amount
              </label>
              <input
                id="gross-amount"
                type="number"
                step="0.01"
                value={bill.summary.grossAmount}
                onChange={(e) => updateSummary('grossAmount', e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="discount-amount" className={labelClass}>
                Hospital Discount
              </label>
              <input
                id="discount-amount"
                type="number"
                step="0.01"
                value={bill.summary.discount}
                onChange={(e) => updateSummary('discount', e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="insurance-contribution" className={labelClass}>
                Insurance Contribution
              </label>
              <input
                id="insurance-contribution"
                type="number"
                step="0.01"
                value={bill.summary.insuranceContribution}
                onChange={(e) => updateSummary('insuranceContribution', e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="advance-paid" className={labelClass}>
                Advance Paid
              </label>
              <input
                id="advance-paid"
                type="number"
                step="0.01"
                value={bill.summary.advancePaid}
                onChange={(e) => updateSummary('advancePaid', e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="patient-payable" className={labelClass}>
                Stated Patient Payable Amount
              </label>
              <input
                id="patient-payable"
                type="number"
                step="0.01"
                value={bill.summary.patientPayable}
                onChange={(e) => updateSummary('patientPayable', e.target.value)}
                className={`${inputClass} font-mono font-semibold tabular-nums`}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
