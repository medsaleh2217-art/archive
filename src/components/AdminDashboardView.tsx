import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AcademicModule,
  AccessRequestRecord,
  AccessRequestStatus,
  CohortMaterial,
  MaterialStatus,
  ModuleLogoRecord,
  UiLang,
} from '../types';
import { getCategoryLabel, type UiDictionary } from '../utils/i18n';
import { getEffectiveMaterialStatus, partitionMaterialsByStatus } from '../utils/studyLogic';

interface AdminDashboardViewProps {
  materials: CohortMaterial[];
  modules: AcademicModule[];
  moduleLogos: Record<string, ModuleLogoRecord>;
  defaultLogoPaths: Record<string, string>;
  missingPdfIds: Set<string>;
  recoverablePdfIds: Set<string>;
  dict: UiDictionary;
  isSyncingFirebase: boolean;
  syncStatusMessage: string | null;
  syncQuotaErrorUrl?: string | null;
  onApprove: (materialId: string) => Promise<void>;
  onReject: (materialId: string) => Promise<void>;
  onEdit: (material: CohortMaterial) => void;
  onDelete: (material: CohortMaterial) => void;
  onPreview: (material: CohortMaterial) => void;
  onDownload: (material: CohortMaterial) => void;
  onSyncSingle: (material: CohortMaterial) => Promise<void>;
  onOpenUpload: () => void;
  onSyncAllToFirebase: () => Promise<void>;
  onUploadModuleLogo: (moduleId: string, file: File) => Promise<void>;
  accessRequests?: AccessRequestRecord[];
  initialTab?: 'requests' | 'pending' | 'all' | 'logos';
  uiLang?: UiLang;
  onUpdateAccessRequest?: (uid: string, status: AccessRequestStatus) => Promise<void>;
  onDeleteAccessRequest?: (uid: string) => Promise<void>;
  onBackHome: () => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  materials,
  modules,
  moduleLogos,
  defaultLogoPaths,
  missingPdfIds,
  recoverablePdfIds,
  dict,
  isSyncingFirebase,
  syncStatusMessage,
  syncQuotaErrorUrl = null,
  onApprove,
  onReject,
  onEdit,
  onDelete,
  onPreview,
  onDownload,
  onSyncSingle,
  onOpenUpload,
  onSyncAllToFirebase,
  onUploadModuleLogo,
  accessRequests = [],
  initialTab,
  uiLang = 'ar',
  onUpdateAccessRequest,
  onDeleteAccessRequest,
  onBackHome,
}) => {
  const isAr = uiLang === 'ar';
  const pendingRequestsCount = useMemo(
    () => accessRequests.filter((r) => r.status === 'pending').length,
    [accessRequests]
  );
  const [activeTab, setActiveTab] = useState<'requests' | 'pending' | 'all' | 'logos'>(
    initialTab ?? (pendingRequestsCount > 0 ? 'requests' : 'pending')
  );
  const [statusFilter, setStatusFilter] = useState<'all' | MaterialStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadingLogoId, setUploadingLogoId] = useState<string | null>(null);

  const { pending, approved, rejected } = useMemo(
    () => partitionMaterialsByStatus(materials),
    [materials]
  );

  const moduleMap = useMemo(() => {
    const map = new Map<string, AcademicModule>();
    for (const m of modules) map.set(m.id, m);
    return map;
  }, [modules]);

  const filteredAll = useMemo(() => {
    const sorted = [...materials].sort((a, b) => b.createdAtMs - a.createdAtMs);
    if (statusFilter === 'all') return sorted;
    return sorted.filter((m) => getEffectiveMaterialStatus(m) === statusFilter);
  }, [materials, statusFilter]);

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header Card */}
      <section className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-ai-card relative overflow-hidden">
        <div
          className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-600 via-blue-600 to-indigo-600"
          aria-hidden="true"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 px-4 py-2 rounded-full transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{dict.backToHome}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{dict.addDocument}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>{dict.adminBadge}</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900">
              {dict.adminPanelTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">{dict.adminPanelSubtitle}</p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-amber-50 border border-amber-200/80 px-3.5 py-2.5 text-center">
              <div className="font-mono text-lg font-extrabold text-amber-700 tabular-nums">
                {pending.length}
              </div>
              <div className="text-[11px] font-semibold text-amber-800">{dict.adminTabPending}</div>
            </div>
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200/80 px-3.5 py-2.5 text-center">
              <div className="font-mono text-lg font-extrabold text-emerald-700 tabular-nums">
                {approved.length}
              </div>
              <div className="text-[11px] font-semibold text-emerald-800">{dict.statusApproved}</div>
            </div>
            <div className="rounded-2xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 text-center">
              <div className="font-mono text-lg font-extrabold text-slate-800 tabular-nums">
                {Object.keys(moduleLogos).length}/{Object.keys(defaultLogoPaths).length}
              </div>
              <div className="text-[11px] font-semibold text-slate-600">Logos</div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center bg-white/90 p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs gap-1">
        <button
          type="button"
          data-testid="admin-tab-requests"
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'requests'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>{isAr ? 'طلبات الانضمام' : "Demandes d'accès"}</span>
          <span
            className={`font-mono text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
              pendingRequestsCount > 0 && activeTab !== 'requests'
                ? 'bg-rose-500 text-white'
                : 'bg-black/15'
            }`}
          >
            {pendingRequestsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'pending'
              ? 'bg-amber-500 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>{dict.adminTabPending}</span>
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full bg-black/15 tabular-nums">
            {pending.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>{dict.adminTabAll}</span>
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full bg-black/15 tabular-nums">
            {materials.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('logos')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'logos'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>{dict.adminTabLogos}</span>
        </button>
      </div>

      {syncStatusMessage && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            syncQuotaErrorUrl
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span>{syncStatusMessage}</span>
          {syncQuotaErrorUrl && (
            <a
              href={syncQuotaErrorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              Firebase Console
            </a>
          )}
        </div>
      )}

      {/* TAB 0: JOIN / ACCESS REQUESTS */}
      {activeTab === 'requests' && (
        <section className="space-y-3.5" data-testid="admin-requests-panel">
          {accessRequests.length === 0 ? (
            <div className="bg-white/95 rounded-3xl border border-slate-200/80 p-10 text-center space-y-2.5 shadow-ai-card">
              <UserCheck className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">
                {isAr ? 'لا توجد طلبات انضمام حالياً' : "Aucune demande d'accès"}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {isAr
                  ? 'عندما يسجل أي مستخدم جديد عبر Google أو البريد الإلكتروني سيظهر طلبه هنا مباشرة مع إشعار فوري.'
                  : "Lorsqu'un nouvel utilisateur se connecte, sa demande apparaîtra ici en temps réel."}
              </p>
            </div>
          ) : (
            accessRequests.map((req) => {
              const isBusy = busyId === `req_${req.uid}`;
              const statusBadge =
                req.status === 'approved'
                  ? {
                      label: isAr ? 'مقبول' : 'Approuvé',
                      cls: 'bg-emerald-100 text-emerald-800',
                    }
                  : req.status === 'rejected'
                  ? {
                      label: isAr ? 'مرفوض' : 'Refusé',
                      cls: 'bg-rose-100 text-rose-800',
                    }
                  : {
                      label: isAr ? 'بانتظار الموافقة' : 'En attente',
                      cls: 'bg-amber-100 text-amber-800',
                    };

              return (
                <article
                  key={req.uid}
                  className={`bg-white/95 rounded-2xl border p-4 sm:p-5 shadow-ai-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    req.status === 'pending'
                      ? 'border-amber-300'
                      : req.status === 'approved'
                      ? 'border-emerald-200'
                      : 'border-rose-200/80'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                      {req.photoURL ? (
                        <img
                          src={req.photoURL}
                          alt={req.displayName}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        (req.displayName || req.email || 'U').slice(0, 2).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-slate-900 truncate">
                          {req.displayName}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${statusBadge.cls}`}
                        >
                          {statusBadge.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate ltr-academic" dir="ltr">
                        {req.email}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono" dir="ltr">
                        {new Date(req.requestedAtMs).toLocaleString(isAr ? 'ar-EG' : 'fr-FR')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                    {req.status !== 'approved' && onUpdateAccessRequest && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleAction(`req_${req.uid}`, () =>
                            onUpdateAccessRequest(req.uid, 'approved')
                          )
                        }
                        className="btn-premium inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isAr ? 'موافقة' : 'Approuver'}</span>
                      </button>
                    )}

                    {req.status !== 'rejected' && onUpdateAccessRequest && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleAction(`req_${req.uid}`, () =>
                            onUpdateAccessRequest(req.uid, 'rejected')
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>
                          {req.status === 'approved'
                            ? isAr
                              ? 'إيقاف الدخول'
                              : 'Révoquer'
                            : isAr
                            ? 'رفض'
                            : 'Refuser'}
                        </span>
                      </button>
                    )}

                    {onDeleteAccessRequest && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleAction(`req_${req.uid}`, () =>
                            onDeleteAccessRequest(req.uid)
                          )
                        }
                        aria-label={isAr ? `حذف طلب ${req.displayName}` : `Supprimer ${req.displayName}`}
                        className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 1: PENDING APPROVALS */}
      {activeTab === 'pending' && (
        <section className="space-y-3.5">
          {pending.length === 0 ? (
            <div className="bg-white/95 rounded-3xl border border-slate-200/80 p-10 text-center space-y-2.5 shadow-ai-card">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">{dict.adminNoPendingTitle}</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">{dict.adminNoPendingDesc}</p>
            </div>
          ) : (
            pending.map((item) => {
              const mod = moduleMap.get(item.moduleId);
              const isBusy = busyId === item.id;
              return (
                <article
                  key={item.id}
                  className="bg-white/95 rounded-2xl border border-amber-200 p-5 shadow-ai-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1 ltr-academic text-left" dir="ltr">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
                        {dict.statusPending}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold">
                        {mod?.titleFr || item.moduleId}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
                        {getCategoryLabel(item.category, dict)}
                      </span>
                      <span>· {item.fileName}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600">
                      {item.ownerName}
                      {item.ownerEmail ? ` (${item.ownerEmail})` : ''} · {item.summaryFr}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => onPreview(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>{dict.readInApp}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleAction(item.id, () => onApprove(item.id))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>{dict.adminApproveBtn}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleAction(item.id, () => onReject(item.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{dict.adminRejectBtn}</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 2: ALL MATERIALS */}
      {activeTab === 'all' && (
        <section className="space-y-4">
          {recoverablePdfIds.size > 0 && (
            <div className="rounded-2xl bg-blue-50 border border-blue-200 px-4 py-3.5 text-xs text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CloudUpload className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-medium">
                  {dict.adminRecoverablePdfHint} ({recoverablePdfIds.size})
                </p>
              </div>
              <button
                type="button"
                disabled={isSyncingFirebase}
                onClick={() => void onSyncAllToFirebase()}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
              >
                {isSyncingFirebase ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                <span>{isSyncingFirebase ? dict.adminSyncingLogos : dict.adminRecoverBrowserBtn}</span>
              </button>
            </div>
          )}

          {missingPdfIds.size > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{dict.adminReuploadPdfHint}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'approved', 'pending', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st === 'all'
                  ? `${dict.catAll} (${materials.length})`
                  : st === 'approved'
                    ? `${dict.statusApproved} (${approved.length})`
                    : st === 'pending'
                      ? `${dict.statusPending} (${pending.length})`
                      : `${dict.statusRejected} (${rejected.length})`}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredAll.map((item) => {
              const mod = moduleMap.get(item.moduleId);
              const effStatus = getEffectiveMaterialStatus(item);
              const isBinary = item.fileType === 'pdf' || item.fileType === 'image';
              const isInFirebase =
                !isBinary || Boolean(item.pdfStoredInFirestore);
              const isRecoverableInBrowser =
                !isInFirebase && isBinary && recoverablePdfIds.has(item.id);
              const isMissingBinary =
                !isInFirebase && !isRecoverableInBrowser && isBinary && missingPdfIds.has(item.id);

              return (
                <article
                  key={item.id}
                  className="bg-white/95 rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1 ltr-academic text-left" dir="ltr">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          effStatus === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : effStatus === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {effStatus === 'approved'
                          ? dict.statusApproved
                          : effStatus === 'pending'
                            ? dict.statusPending
                            : dict.statusRejected}
                      </span>

                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold">
                        {mod?.titleFr || item.moduleId}
                      </span>

                      {isInFirebase ? (
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold">
                          {dict.adminFirebaseStoredBadge}
                        </span>
                      ) : isRecoverableInBrowser ? (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                          {dict.adminRecoverablePdfBadge}
                        </span>
                      ) : isMissingBinary ? (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                          {dict.adminMissingBinaryBadge}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                          {dict.adminLocalOnlyBadge}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="truncate">{item.title}</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      {item.fileName} · {item.ownerName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end w-full lg:w-auto">
                    {effStatus !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleAction(item.id, () => onApprove(item.id))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{dict.adminApproveBtn}</span>
                      </button>
                    )}
                    {isRecoverableInBrowser && (
                      <button
                        type="button"
                        disabled={busyId === item.id || isSyncingFirebase}
                        onClick={() => void handleAction(item.id, () => onSyncSingle(item))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-60"
                      >
                        {busyId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CloudUpload className="w-3.5 h-3.5" />
                        )}
                        <span>{dict.adminSyncSingleBtn}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onPreview(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{dict.readInApp}</span>
                    </button>
                    {!isMissingBinary && (
                      <button
                        type="button"
                        onClick={() => onDownload(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{dict.downloadFile}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{dict.editFile}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{dict.deleteFile}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: MODULE LOGOS & FIREBASE SYNC */}
      {activeTab === 'logos' && (
        <section className="space-y-4">
          <div className="bg-white/95 rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-ai-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">{dict.adminTabLogos}</h2>
              {syncStatusMessage && (
                <p className="text-xs font-semibold text-emerald-700">{syncStatusMessage}</p>
              )}
            </div>

            <button
              type="button"
              disabled={isSyncingFirebase}
              onClick={() => void onSyncAllToFirebase()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {isSyncingFirebase ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              <span>{isSyncingFirebase ? dict.adminSyncingLogos : dict.adminSyncLogosBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((mod) => {
              const storedLogo = moduleLogos[mod.id];
              const fallbackPath = defaultLogoPaths[mod.id];
              const previewSrc = storedLogo?.dataUrl || fallbackPath;
              const isUploadingThis = uploadingLogoId === mod.id;

              return (
                <div
                  key={mod.id}
                  className="bg-white/95 rounded-2xl border border-slate-200/90 p-4 flex items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="flex items-center gap-3 min-w-0 ltr-academic text-left" dir="ltr">
                    <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                      {previewSrc ? (
                        <img
                          src={previewSrc}
                          alt={mod.titleFr}
                          className="w-full h-full object-cover p-1"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{mod.titleFr}</p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          storedLogo
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {storedLogo ? dict.adminFirebaseStoredBadge : dict.adminLocalOnlyBadge}
                      </span>
                    </div>
                  </div>

                  <label className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 cursor-pointer transition-colors">
                    {isUploadingThis ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="w-3.5 h-3.5" />
                    )}
                    <span>{dict.adminChangeLogoBtn}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="sr-only"
                      disabled={isUploadingThis}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingLogoId(mod.id);
                        try {
                          await onUploadModuleLogo(mod.id, file);
                        } finally {
                          setUploadingLogoId(null);
                        }
                      }}
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
