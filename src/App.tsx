/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  AppView,
  AuditHistoryItem,
  AuditReport,
  ClarificationLetter,
  FindingStatus,
  HospitalBill,
  PrototypeUser,
  UserSettings,
} from './types/audit';
import { createDemoBill } from './data/demoBill';
import {
  extractBillData,
  generateClarificationLetter,
  normalizeBillData,
  runAuditRules,
} from './services/billService';
import {
  clearAllLocalData,
  DEFAULT_SETTINGS,
  loadAuditHistory,
  loadPrototypeUser,
  loadSettings,
  saveAuditHistory,
  savePrototypeUser,
  saveSettings,
  upsertHistoryItem,
} from './services/storageService';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import {
  DashboardSidebar,
  resolveSidebarKey,
  SidebarNavKey,
} from './components/DashboardSidebar';
import { DashboardHeader } from './components/DashboardHeader';
import { SignInModal } from './components/SignInModal';
import { ErrorState } from './components/ErrorState';
import { LandingPage } from './pages/LandingPage';
import { UploadPage } from './pages/UploadPage';
import { ProcessingPage } from './pages/ProcessingPage';
import { ExtractedReviewPage } from './pages/ExtractedReviewPage';
import { AuditDashboardPage } from './pages/AuditDashboardPage';
import { FindingDetailPage } from './pages/FindingDetailPage';
import { ReportPage } from './pages/ReportPage';
import { LetterPage } from './pages/LetterPage';
import { AuditHistoryPage } from './pages/AuditHistoryPage';
import { SettingsPrivacyPage } from './pages/SettingsPrivacyPage';

const WORKSPACE_HEADER_META: Record<
  Exclude<AppView, 'landing'>,
  { heading: string; subtitle: string }
> = {
  upload: {
    heading: 'Audit My Hospital Bill',
    subtitle: 'Upload a bill statement or load the fictional demo bill for local review',
  },
  processing: {
    heading: 'Forensic Extraction & Analysis',
    subtitle: 'Running deterministic verification checks sequentially',
  },
  review: {
    heading: 'Review Extracted Bill Data',
    subtitle: 'Verify dates, summary totals, and itemized charges before auditing',
  },
  dashboard: {
    heading: 'Forensic Audit Dashboard',
    subtitle: 'Transparent summary of itemized charges, variances, and findings',
  },
  'finding-detail': {
    heading: 'Finding Detail & Evidence',
    subtitle: 'Inspect calculation formula, timeline context, and questions to ask',
  },
  report: {
    heading: 'Printable Audit Report',
    subtitle: 'Export CSV, print, or save as PDF with optional identifier masking',
  },
  letter: {
    heading: 'Clarification Letter Generator',
    subtitle: 'Draft a polite, itemized clarification request for the billing team',
  },
  history: {
    heading: 'Audit History',
    subtitle: 'Locally stored audit snapshots from your browser session',
  },
  privacy: {
    heading: 'Settings & Privacy',
    subtitle: 'Configure audit thresholds, theme preferences, and privacy safeguards',
  },
};

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [history, setHistory] = useState<AuditHistoryItem[]>(() => loadAuditHistory());
  const [user, setUser] = useState<PrototypeUser | null>(() => loadPrototypeUser());

  const [view, setView] = useState<AppView>('landing');
  const [privacyFocus, setPrivacyFocus] = useState<'settings' | 'privacy'>('privacy');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [dashboardSearchQuery, setDashboardSearchQuery] = useState('');

  const [activeBill, setActiveBill] = useState<HospitalBill | null>(null);
  const [activeReport, setActiveReport] = useState<AuditReport | null>(null);
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [activeLetter, setActiveLetter] = useState<ClarificationLetter | null>(null);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [pendingUploadConsent, setPendingUploadConsent] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [processingMode, setProcessingMode] = useState<'extracting' | 'auditing'>('extracting');
  const [processStep, setProcessStep] = useState(0);
  const [processPercent, setProcessPercent] = useState(0);
  const [appError, setAppError] = useState<string | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  const handleUpdateSettings = (next: UserSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleNavigate = (targetView: AppView, anchorId?: string) => {
    setAppError(null);
    setView(targetView);
    if (anchorId) {
      window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartDemo = () => {
    if (isBusy) return;
    setAppError(null);
    const demo = createDemoBill();
    setActiveBill(demo);
    setActiveReport(null);
    setActiveLetter(null);
    setSelectedFindingId(null);
    handleNavigate('review');
  };

  const handleStartExtraction = async (file: File) => {
    if (isBusy) return;
    setPendingUploadFile(file);
    setPendingUploadConsent(true);
    setIsBusy(true);
    setAppError(null);
    setProcessingMode('extracting');
    setProcessStep(0);
    setProcessPercent(10);
    setView('processing');
    window.scrollTo({ top: 0 });

    try {
      const extracted = await extractBillData(
        file,
        (stepIdx, pct) => {
          setProcessStep(stepIdx);
          setProcessPercent(pct);
        },
        true
      );
      setActiveBill(normalizeBillData(extracted));
      setActiveReport(null);
      setActiveLetter(null);
      setPendingUploadFile(null);
      setPendingUploadConsent(false);
      setView('review');
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'We could not extract data from that file. Please try again with a clearer PDF or image, or inspect the Demo Bill.';
      setAppError(message);
      setView('upload');
    } finally {
      setIsBusy(false);
    }
  };

  const syncReportToHistory = (report: AuditReport, status: AuditHistoryItem['status'] = 'Reviewed') => {
    const item: AuditHistoryItem = {
      id: report.id,
      reportId: report.id,
      title: report.title,
      hospitalName: report.bill.hospital.name,
      billNumber: report.bill.hospital.billNumber,
      billDate: report.bill.hospital.billDate,
      auditDate: report.generatedAt,
      totalAmount: report.metrics.totalBilledAmount,
      flaggedAmount: report.metrics.potentiallyQuestionableAmount,
      findingsCount: report.findings.length,
      highPriorityCount: report.metrics.highPriorityCount,
      status,
      reportSnapshot: report,
    };
    const nextHistory = upsertHistoryItem(item);
    setHistory(nextHistory);
  };

  const handleRunAudit = async (billToAudit: HospitalBill) => {
    if (isBusy) return;
    setIsBusy(true);
    setAppError(null);
    setProcessingMode('auditing');
    setProcessStep(3);
    setProcessPercent(64);
    setView('processing');
    window.scrollTo({ top: 0 });

    try {
      const report = await runAuditRules(billToAudit, settings, (stepIdx, pct) => {
        setProcessStep(stepIdx);
        setProcessPercent(pct);
      });
      setActiveBill(report.bill);
      setActiveReport(report);
      setSelectedFindingId(null);
      setActiveLetter(null);
      syncReportToHistory(report, 'Reviewed');
      setView('dashboard');
      window.scrollTo({ top: 0 });
    } catch {
      setAppError('An unexpected error occurred while running audit rules. Please verify your bill values.');
      setView('review');
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateFindingStatus = (findingId: string, status: FindingStatus) => {
    if (!activeReport) return;
    const updated: AuditReport = {
      ...activeReport,
      findings: activeReport.findings.map((f) =>
        f.id === findingId ? { ...f, status } : f
      ),
    };
    setActiveReport(updated);
    syncReportToHistory(updated);
  };

  const handleUpdateFindingNotes = (findingId: string, notes: string) => {
    if (!activeReport) return;
    const updated: AuditReport = {
      ...activeReport,
      findings: activeReport.findings.map((f) =>
        f.id === findingId ? { ...f, userNotes: notes } : f
      ),
    };
    setActiveReport(updated);
    syncReportToHistory(updated);
  };

  const handleOpenLetter = (preselectedIds?: string[]) => {
    if (!activeReport) {
      handleNavigate('letter');
      return;
    }
    const defaultIds =
      preselectedIds && preselectedIds.length > 0
        ? preselectedIds
        : activeReport.findings
            .filter((f) => f.status !== 'accepted')
            .map((f) => f.id);

    const senderName = user?.name || '[Your Full Name / Authorized Representative]';
    const senderContact = user?.email && !user.email.includes('prototype.invalid')
      ? user.email
      : '[Your Phone Number / Email Address]';

    const generated = generateClarificationLetter(
      activeReport,
      defaultIds,
      senderName,
      senderContact,
      settings
    );
    setActiveLetter(generated);
    handleNavigate('letter');
  };

  const handleRegenerateLetter = (
    selectedIds: string[],
    senderName: string,
    senderContact: string
  ) => {
    if (!activeReport) return;
    const updated = generateClarificationLetter(
      activeReport,
      selectedIds,
      senderName,
      senderContact,
      settings
    );
    setActiveLetter(updated);
  };

  const handleToggleMask = (hide: boolean) => {
    if (!activeReport) return;
    const updated = { ...activeReport, hideSensitiveInfo: hide };
    setActiveReport(updated);
    syncReportToHistory(updated);
  };

  const handleOpenHistoryItem = (item: AuditHistoryItem, targetView: 'dashboard' | 'report' = 'dashboard') => {
    setActiveBill(item.reportSnapshot.bill);
    setActiveReport(item.reportSnapshot);
    setSelectedFindingId(null);
    setActiveLetter(null);
    handleNavigate(targetView);
  };

  const handleRenameHistory = (id: string, newTitle: string) => {
    const next = history.map((item) =>
      item.id === id
        ? {
            ...item,
            title: newTitle,
            reportSnapshot: { ...item.reportSnapshot, title: newTitle },
          }
        : item
    );
    setHistory(next);
    saveAuditHistory(next);
  };

  const handleDeleteHistory = (id: string) => {
    const next = history.filter((item) => item.id !== id);
    setHistory(next);
    saveAuditHistory(next);
  };

  const handleClearAllData = () => {
    clearAllLocalData();
    setHistory([]);
    setUser(null);
    setSettings(DEFAULT_SETTINGS);
    setActiveBill(null);
    setActiveReport(null);
    setActiveLetter(null);
    setSelectedFindingId(null);
  };

  const handleSidebarSelect = (key: SidebarNavKey) => {
    if (key === 'dashboard') {
      handleNavigate('dashboard');
      return;
    }
    if (key === 'upload') {
      handleNavigate('upload');
      return;
    }
    if (key === 'history') {
      handleNavigate('history');
      return;
    }
    if (key === 'findings') {
      handleNavigate('dashboard', 'findings-section');
      return;
    }
    if (key === 'report') {
      handleNavigate('report');
      return;
    }
    if (key === 'letter') {
      handleOpenLetter();
      return;
    }
    if (key === 'settings') {
      setPrivacyFocus('settings');
      handleNavigate('privacy', 'settings-section');
      return;
    }
    if (key === 'privacy') {
      setPrivacyFocus('privacy');
      handleNavigate('privacy', 'privacy-section');
    }
  };

  const currentFinding =
    activeReport && selectedFindingId
      ? activeReport.findings.find((f) => f.id === selectedFindingId) ?? null
      : null;

  const missingWorkspaceData =
    (view === 'review' && !activeBill) ||
    ((view === 'dashboard' || view === 'report' || view === 'letter') && !activeReport) ||
    (view === 'finding-detail' && (!activeReport || !currentFinding));

  // Landing Page View (Marketing / Entry Shell)
  if (view === 'landing') {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#30232A] dark:bg-[#160C10] dark:text-[#F6EFF1]">
        <Header
          currentView={view}
          onNavigate={handleNavigate}
          onStartDemo={handleStartDemo}
          user={user}
          onOpenSignIn={() => setSignInOpen(true)}
        />
        <main className="flex-1">
          <LandingPage
            onNavigate={(v) => handleNavigate(v)}
            onStartDemo={handleStartDemo}
          />
        </main>
        <Footer onNavigate={handleNavigate} onStartDemo={handleStartDemo} />
        <SignInModal
          open={signInOpen}
          user={user}
          onClose={() => setSignInOpen(false)}
          onSignIn={(nextUser) => {
            setUser(nextUser);
            savePrototypeUser(nextUser);
          }}
          onSignOut={() => {
            setUser(null);
            savePrototypeUser(null);
          }}
        />
      </div>
    );
  }

  // Workspace Shell (Deep Burgundy Sidebar + Warm Cream Header)
  const headerMeta = WORKSPACE_HEADER_META[view];
  const welcomeSubtitle = user
    ? `Welcome back, ${user.name} (${user.role}) · ${headerMeta.subtitle}`
    : headerMeta.subtitle;

  return (
    <div className="flex min-h-screen bg-[#FAF7F2] text-[#30232A] dark:bg-[#160C10] dark:text-[#F6EFF1]">
      <DashboardSidebar
        activeKey={resolveSidebarKey(view, privacyFocus)}
        hasActiveReport={Boolean(activeReport)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectNav={handleSidebarSelect}
        onNavigateHome={() => handleNavigate('landing')}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          heading={headerMeta.heading}
          welcomeSubtitle={welcomeSubtitle}
          showSearch={view === 'dashboard' && Boolean(activeReport)}
          searchQuery={dashboardSearchQuery}
          onSearchChange={setDashboardSearchQuery}
          notifications={activeReport?.findings ?? []}
          user={user}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onOpenProfile={() => setSignInOpen(true)}
          onSelectFinding={(fid) => {
            setSelectedFindingId(fid);
            handleNavigate('finding-detail');
          }}
        />

        <main className="flex-1">
          {appError && (
            <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
              <ErrorState
                message={appError}
                retryLabel={view === 'upload' && pendingUploadFile ? 'Retry Upload' : 'Dismiss'}
                onRetry={() => {
                  if (view === 'upload' && pendingUploadFile) {
                    void handleStartExtraction(pendingUploadFile);
                  } else {
                    setAppError(null);
                  }
                }}
                secondaryLabel={view === 'upload' && pendingUploadFile ? 'Dismiss' : undefined}
                onSecondaryAction={
                  view === 'upload' && pendingUploadFile ? () => setAppError(null) : undefined
                }
              />
            </div>
          )}

          {view === 'upload' && (
            <UploadPage
              selectedFile={pendingUploadFile}
              consentChecked={pendingUploadConsent}
              onSelectFile={(f) => {
                setAppError(null);
                setPendingUploadFile(f);
              }}
              onConsentChange={(checked) => setPendingUploadConsent(checked)}
              onStartExtraction={handleStartExtraction}
              onStartDemo={handleStartDemo}
              isBusy={isBusy}
            />
          )}

          {view === 'processing' && (
            <ProcessingPage
              activeStepIndex={processStep}
              percent={processPercent}
              mode={processingMode}
            />
          )}

          {view === 'review' && activeBill && (
            <ExtractedReviewPage
              bill={activeBill}
              settings={settings}
              onUpdateBill={setActiveBill}
              onRunAudit={handleRunAudit}
              isBusy={isBusy}
            />
          )}

          {view === 'dashboard' && activeReport && (
            <AuditDashboardPage
              report={activeReport}
              history={history}
              settings={settings}
              searchQuery={dashboardSearchQuery}
              onSearchChange={setDashboardSearchQuery}
              onUpdateFindingStatus={handleUpdateFindingStatus}
              onUpdateFindingNotes={handleUpdateFindingNotes}
              onOpenFindingPage={(findingId) => {
                setSelectedFindingId(findingId);
                handleNavigate('finding-detail');
              }}
              onOpenReport={() => handleNavigate('report')}
              onOpenLetter={() => handleOpenLetter()}
              onBackToReview={() => handleNavigate('review')}
              onAuditNewBill={() => handleNavigate('upload')}
              onOpenHistoryItem={(item) => handleOpenHistoryItem(item, 'dashboard')}
              onOpenAllHistory={() => handleNavigate('history')}
            />
          )}

          {view === 'finding-detail' && activeReport && currentFinding && (
            <FindingDetailPage
              report={activeReport}
              finding={currentFinding}
              settings={settings}
              onBack={() => handleNavigate('dashboard')}
              onUpdateStatus={handleUpdateFindingStatus}
              onUpdateNotes={handleUpdateFindingNotes}
              onGenerateLetterForFinding={(fid) => handleOpenLetter([fid])}
            />
          )}

          {view === 'report' && activeReport && (
            <ReportPage
              report={activeReport}
              settings={settings}
              onBack={() => handleNavigate('dashboard')}
              onGenerateLetter={() => handleOpenLetter()}
              onToggleMask={handleToggleMask}
            />
          )}

          {view === 'letter' && activeReport && activeLetter && (
            <LetterPage
              report={activeReport}
              letter={activeLetter}
              settings={settings}
              onChangeLetter={setActiveLetter}
              onRegenerate={handleRegenerateLetter}
              onBackToDashboard={() => handleNavigate('dashboard')}
              onOpenReport={() => handleNavigate('report')}
            />
          )}

          {view === 'history' && (
            <AuditHistoryPage
              history={history}
              settings={settings}
              onOpenAudit={(item) => handleOpenHistoryItem(item, 'dashboard')}
              onDownloadReport={(item) => handleOpenHistoryItem(item, 'report')}
              onRenameAudit={handleRenameHistory}
              onDeleteAudit={handleDeleteHistory}
              onStartDemo={handleStartDemo}
            />
          )}

          {view === 'privacy' && (
            <SettingsPrivacyPage
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onClearAllData={handleClearAllData}
            />
          )}

          {missingWorkspaceData && (
            <div className="mx-auto max-w-3xl px-4 py-12">
              <ErrorState
                title="No active hospital bill selected"
                message="Start by uploading a hospital bill or loading the fictional demo bill to review extracted data, audit findings, reports, and clarification letters."
                retryLabel="Load Fictional Demo Bill"
                onRetry={handleStartDemo}
              />
            </div>
          )}
        </main>

        <Footer onNavigate={handleNavigate} onStartDemo={handleStartDemo} />
      </div>

      <SignInModal
        open={signInOpen}
        user={user}
        onClose={() => setSignInOpen(false)}
        onSignIn={(nextUser) => {
          setUser(nextUser);
          savePrototypeUser(nextUser);
        }}
        onSignOut={() => {
          setUser(null);
          savePrototypeUser(null);
        }}
      />
    </div>
  );
}
