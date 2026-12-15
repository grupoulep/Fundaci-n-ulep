import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarOff,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type { PaymentRecord } from '../security/firestoreTramites';

export type PagosSubTab = 'pagos' | 'registrar-personas' | 'registrar-lista';
export type PaymentFilterKey = 'todos' | 'pagado' | 'pendiente' | 'mora' | 'sin-fecha';
type PaymentSortKey = 'recientes' | 'fecha-asc' | 'fecha-desc' | 'cedula-asc';

export interface SavePaymentInput {
  cedula: string;
  reference: string;
  amount: string;
  concept: string;
  isPaid: boolean;
  hasDueDate: boolean;
  dueDate: string;
}

interface AdminPagosSectionProps {
  payments: PaymentRecord[];
  loading: boolean;
  isFirebaseAdmin: boolean;
  importing: boolean;
  notice: { type: 'ok' | 'err'; text: string } | null;
  onClearNotice: () => void;
  onSavePayment: (
    input: SavePaymentInput,
    editingTarget?: PaymentRecord | null
  ) => Promise<{ ok: boolean; message: string }>;
  onUploadBulkFile: (file: File) => Promise<void>;
  onDownloadTemplate: () => void;
  onExportCsv: (rows: PaymentRecord[], label?: string) => void;
  onToggleStatus: (item: PaymentRecord) => Promise<void>;
  onDeletePayment: (item: PaymentRecord) => Promise<void>;
  formatSpanishDate: (dateStr: string) => string;
  getTodayDateStamp: () => string;
}

const CEDULA_REGEX = /^[0-9]{5,15}$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function isPaymentOverdue(item: PaymentRecord, todayStamp: string): boolean {
  return (
    !item.isPaid &&
    item.hasDueDate &&
    DATE_REGEX.test(item.dueDate) &&
    item.dueDate < todayStamp
  );
}

export function hasNoExpirationDate(item: PaymentRecord): boolean {
  return !item.hasDueDate || !DATE_REGEX.test(item.dueDate);
}

export default function AdminPagosSection({
  payments,
  loading,
  isFirebaseAdmin,
  importing,
  notice,
  onClearNotice,
  onSavePayment,
  onUploadBulkFile,
  onDownloadTemplate,
  onExportCsv,
  onToggleStatus,
  onDeletePayment,
  formatSpanishDate,
  getTodayDateStamp,
}: AdminPagosSectionProps) {
  const [subTab, setSubTab] = useState<PagosSubTab>('pagos');

  // Table filters & search
  const [statusFilter, setStatusFilter] = useState<PaymentFilterKey>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<PaymentSortKey>('recientes');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Person-by-person registration form state
  const [pCedula, setPCedula] = useState('');
  const [pReference, setPReference] = useState('');
  const [pAmount, setPAmount] = useState('');
  const [pConcept, setPConcept] = useState('');
  const [pIsPaid, setPIsPaid] = useState(false);
  const [pNoDueDate, setPNoDueDate] = useState(false);
  const [pDueDate, setPDueDate] = useState('');
  const [savingNew, setSavingNew] = useState(false);
  const [formLocalError, setFormLocalError] = useState('');

  // Edit modal state (triggered from Pagos table)
  const [editingItem, setEditingItem] = useState<PaymentRecord | null>(null);
  const [editReference, setEditReference] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editConcept, setEditConcept] = useState('');
  const [editIsPaid, setEditIsPaid] = useState(false);
  const [editNoDueDate, setEditNoDueDate] = useState(false);
  const [editDueDate, setEditDueDate] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Bulk list tab state
  const [dragActive, setDragActive] = useState(false);
  const [exportFilter, setExportFilter] = useState<PaymentFilterKey>('todos');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const todayStamp = getTodayDateStamp();

  const counts = useMemo(() => {
    let pagado = 0;
    let pendiente = 0;
    let mora = 0;
    let sinFecha = 0;

    for (const item of payments) {
      if (item.isPaid) {
        pagado += 1;
      } else {
        pendiente += 1;
      }
      if (isPaymentOverdue(item, todayStamp)) {
        mora += 1;
      }
      if (hasNoExpirationDate(item)) {
        sinFecha += 1;
      }
    }

    return {
      todos: payments.length,
      pagado,
      pendiente,
      mora,
      sinFecha,
    };
  }, [payments, todayStamp]);

  const filterByKey = (list: PaymentRecord[], key: PaymentFilterKey): PaymentRecord[] => {
    switch (key) {
      case 'pagado':
        return list.filter((item) => item.isPaid);
      case 'pendiente':
        return list.filter((item) => !item.isPaid);
      case 'mora':
        return list.filter((item) => isPaymentOverdue(item, todayStamp));
      case 'sin-fecha':
        return list.filter((item) => hasNoExpirationDate(item));
      default:
        return list;
    }
  };

  const filteredPayments = useMemo(() => {
    const byStatus = filterByKey(payments, statusFilter);
    const q = searchQuery.trim().toLowerCase();
    const bySearch = q
      ? byStatus.filter(
          (item) =>
            item.cedula.toLowerCase().includes(q) ||
            item.reference.toLowerCase().includes(q) ||
            item.concept.toLowerCase().includes(q) ||
            item.amount.toLowerCase().includes(q)
        )
      : byStatus;

    const sorted = [...bySearch];
    sorted.sort((a, b) => {
      if (sortBy === 'cedula-asc') {
        return a.cedula.localeCompare(b.cedula, 'es', { numeric: true });
      }
      if (sortBy === 'fecha-asc') {
        const da = a.hasDueDate && DATE_REGEX.test(a.dueDate) ? a.dueDate : '9999-12-31';
        const db = b.hasDueDate && DATE_REGEX.test(b.dueDate) ? b.dueDate : '9999-12-31';
        return da.localeCompare(db);
      }
      if (sortBy === 'fecha-desc') {
        const da = a.hasDueDate && DATE_REGEX.test(a.dueDate) ? a.dueDate : '0000-01-01';
        const db = b.hasDueDate && DATE_REGEX.test(b.dueDate) ? b.dueDate : '0000-01-01';
        return db.localeCompare(da);
      }
      const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });

    return sorted;
  }, [payments, statusFilter, searchQuery, sortBy, todayStamp]);

  const exportRows = useMemo(
    () => filterByKey(payments, exportFilter),
    [payments, exportFilter, todayStamp]
  );

  const resetCreateForm = () => {
    setPCedula('');
    setPReference('');
    setPAmount('');
    setPConcept('');
    setPIsPaid(false);
    setPNoDueDate(false);
    setPDueDate('');
    setFormLocalError('');
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLocalError('');
    onClearNotice();

    if (!isFirebaseAdmin) {
      setFormLocalError(
        'Conecta primero tu cuenta Google autorizada para guardar registros en Firestore.'
      );
      return;
    }

    const cleanCedula = pCedula.replace(/\D/g, '');
    const cleanRef = pReference.trim().slice(0, 60);
    const cleanAmount = pAmount.trim().slice(0, 40);
    const cleanConcept = pConcept.trim().slice(0, 160);
    const hasDueDate = !pNoDueDate;
    const cleanDueDate = hasDueDate ? pDueDate.trim() : '';

    if (!CEDULA_REGEX.test(cleanCedula)) {
      setFormLocalError('Ingresa un número de cédula válido (solo dígitos, entre 5 y 15 números).');
      return;
    }
    if (!cleanRef) {
      setFormLocalError('Ingresa el número de referencia del pago.');
      return;
    }
    if (hasDueDate && !DATE_REGEX.test(cleanDueDate)) {
      setFormLocalError(
        'Selecciona una fecha límite válida o marca la opción "Sin fecha de caducidad".'
      );
      return;
    }

    setSavingNew(true);
    try {
      const res = await onSavePayment(
        {
          cedula: cleanCedula,
          reference: cleanRef,
          amount: cleanAmount,
          concept: cleanConcept,
          isPaid: pIsPaid,
          hasDueDate,
          dueDate: cleanDueDate,
        },
        null
      );
      if (res.ok) {
        resetCreateForm();
      } else {
        setFormLocalError(res.message);
      }
    } finally {
      setSavingNew(false);
    }
  };

  const openEditModal = (item: PaymentRecord) => {
    setEditingItem(item);
    setEditReference(item.reference);
    setEditAmount(item.amount);
    setEditConcept(item.concept);
    setEditIsPaid(item.isPaid);
    setEditNoDueDate(!item.hasDueDate);
    setEditDueDate(item.hasDueDate ? item.dueDate : '');
    setEditError('');
  };

  const closeEditModal = () => {
    if (editSaving) return;
    setEditingItem(null);
    setEditError('');
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingItem) return;
    setEditError('');

    const cleanRef = editReference.trim().slice(0, 60);
    const cleanAmount = editAmount.trim().slice(0, 40);
    const cleanConcept = editConcept.trim().slice(0, 160);
    const hasDueDate = !editNoDueDate;
    const cleanDueDate = hasDueDate ? editDueDate.trim() : '';

    if (!cleanRef) {
      setEditError('Ingresa el número de referencia del pago.');
      return;
    }
    if (hasDueDate && !DATE_REGEX.test(cleanDueDate)) {
      setEditError(
        'Selecciona una fecha límite válida o marca la opción "Sin fecha de caducidad".'
      );
      return;
    }

    setEditSaving(true);
    try {
      const res = await onSavePayment(
        {
          cedula: editingItem.cedula,
          reference: cleanRef,
          amount: cleanAmount,
          concept: cleanConcept,
          isPaid: editIsPaid,
          hasDueDate,
          dueDate: cleanDueDate,
        },
        editingItem
      );
      if (res.ok) {
        setEditingItem(null);
      } else {
        setEditError(res.message);
      }
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleRowStatus = async (item: PaymentRecord) => {
    setTogglingId(item.id);
    try {
      await onToggleStatus(item);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async (item: PaymentRecord) => {
    setDeletingId(item.id);
    try {
      await onDeletePayment(item);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void onUploadBulkFile(file);
    }
  };

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (importing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void onUploadBulkFile(file);
    }
  };

  const filterTabs: {
    key: PaymentFilterKey;
    label: string;
    count: number;
    activeClass: string;
  }[] = [
    {
      key: 'todos',
      label: 'Todos',
      count: counts.todos,
      activeClass: 'bg-brand text-on-brand border-brand',
    },
    {
      key: 'pagado',
      label: 'Pagaron',
      count: counts.pagado,
      activeClass: 'bg-emerald-700 text-on-brand border-emerald-700',
    },
    {
      key: 'pendiente',
      label: 'Faltan por pagar',
      count: counts.pendiente,
      activeClass: 'bg-amber-600 text-on-brand border-amber-600',
    },
    {
      key: 'mora',
      label: 'En mora',
      count: counts.mora,
      activeClass: 'bg-red-700 text-on-brand border-red-700',
    },
    {
      key: 'sin-fecha',
      label: 'Sin fecha de caducidad',
      count: counts.sinFecha,
      activeClass: 'bg-brand-dark text-on-brand border-brand-dark',
    },
  ];

  const hasActiveTableFilters =
    statusFilter !== 'todos' || searchQuery.trim().length > 0 || sortBy !== 'recientes';

  return (
    <div className="space-y-6">
      {/* Header + 3 Sub-Tabs Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-border-subtle">
        <div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-brand-dark tracking-tight">
            Gestión de Pagos
          </h3>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Administra registros individuales, carga listas masivas y filtra el estado de cartera en
            tiempo real.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Subsecciones de Pagos"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface-secondary border border-border-subtle self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'pagos'}
            onClick={() => {
              setSubTab('pagos');
              onClearNotice();
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'pagos'
                ? 'bg-brand text-on-brand shadow-xs'
                : 'text-ink-muted hover:text-brand-dark hover:bg-surface'
            }`}
          >
            <ReceiptText className="w-4 h-4 shrink-0" />
            <span>Pagos</span>
            <span
              className={`text-[11px] tabular-nums font-bold px-1.5 py-0.5 rounded ${
                subTab === 'pagos'
                  ? 'bg-on-brand/20 text-on-brand'
                  : 'bg-surface text-ink-muted'
              }`}
            >
              {payments.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'registrar-personas'}
            onClick={() => {
              setSubTab('registrar-personas');
              setFormLocalError('');
              onClearNotice();
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'registrar-personas'
                ? 'bg-brand text-on-brand shadow-xs'
                : 'text-ink-muted hover:text-brand-dark hover:bg-surface'
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>Registrar personas</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'registrar-lista'}
            onClick={() => {
              setSubTab('registrar-lista');
              onClearNotice();
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'registrar-lista'
                ? 'bg-brand text-on-brand shadow-xs'
                : 'text-ink-muted hover:text-brand-dark hover:bg-surface'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Registrar lista</span>
          </button>
        </div>
      </div>

      {/* Global Pagos Feedback Banner */}
      {notice && (
        <div
          role="status"
          className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{notice.text}</span>
          <div className="flex items-center gap-2 shrink-0">
            {notice.type === 'ok' && subTab !== 'pagos' && (
              <button
                type="button"
                onClick={() => setSubTab('pagos')}
                className="text-xs font-bold underline underline-offset-2 cursor-pointer"
              >
                Ver tabla
              </button>
            )}
            <button
              type="button"
              onClick={onClearNotice}
              aria-label="Cerrar notificación"
              className="p-1 rounded hover:bg-black/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 1: PAGOS (TABLE + FILTERS + INLINE EDIT MODAL)              */}
      {/* =================================================================== */}
      {subTab === 'pagos' && (
        <div className="space-y-5">
          {/* Status Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {filterTabs.map((tab) => {
              const isActive = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? tab.activeClass
                      : 'border-border-subtle bg-surface text-ink hover:bg-surface-secondary'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums font-bold ${
                      isActive ? 'text-on-brand/90' : 'text-ink-muted'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Sort Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por cédula, referencia, concepto o valor..."
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-surface-secondary border border-border-subtle text-xs sm:text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Ordenar pagos"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as PaymentSortKey)}
                className="px-3 py-2.5 rounded-lg bg-surface-secondary border border-border-subtle text-xs font-semibold text-ink focus:outline-none focus:bg-surface focus:border-brand"
              >
                <option value="recientes">Orden: Más recientes</option>
                <option value="fecha-asc">Fecha límite: Próxima</option>
                <option value="fecha-desc">Fecha límite: Lejana</option>
                <option value="cedula-asc">Cédula: Ascendente</option>
              </select>

              {hasActiveTableFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('todos');
                    setSearchQuery('');
                    setSortBy('recientes');
                  }}
                  className="px-3 py-2.5 rounded-lg border border-border-subtle bg-surface hover:bg-surface-secondary text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer whitespace-nowrap"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>

          {/* Payments Data Table */}
          {loading ? (
            <div className="rounded-xl border border-border-subtle bg-surface-secondary py-12 px-4 text-center text-sm text-ink-muted">
              Cargando registros de pagos...
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-surface-secondary py-12 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-ink">
                {payments.length === 0
                  ? 'Aún no hay pagos registrados.'
                  : 'No se encontraron registros con los filtros seleccionados.'}
              </p>
              <p className="text-xs text-ink-muted">
                {payments.length === 0
                  ? 'Usa "Registrar personas" o "Registrar lista" para agregar los primeros registros.'
                  : 'Prueba cambiando el estado o limpiando la búsqueda.'}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="bg-surface-secondary border-b border-border-subtle text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      <th className="py-3 px-4">Cédula</th>
                      <th className="py-3 px-4">Referencia</th>
                      <th className="py-3 px-4">Concepto</th>
                      <th className="py-3 px-4">Valor</th>
                      <th className="py-3 px-4">Fecha límite</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle text-xs sm:text-sm">
                    {filteredPayments.map((item) => {
                      const overdue = isPaymentOverdue(item, todayStamp);
                      const noDate = hasNoExpirationDate(item);
                      const isDeletingConfirm = confirmDeleteId === item.id;
                      const isBusy = togglingId === item.id || deletingId === item.id;

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-surface-secondary/60 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-bold text-brand-dark tabular-nums whitespace-nowrap">
                            {item.cedula}
                          </td>

                          <td className="py-3.5 px-4 font-semibold text-ink tabular-nums whitespace-nowrap">
                            {item.reference}
                          </td>

                          <td className="py-3.5 px-4 text-ink-muted max-w-[220px]">
                            <span className="line-clamp-2">
                              {item.concept || '—'}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-bold text-brand tabular-nums whitespace-nowrap">
                            {item.amount || '—'}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {noDate ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                                <CalendarOff className="w-3.5 h-3.5 shrink-0" />
                                <span>Sin caducidad</span>
                              </span>
                            ) : (
                              <div className="space-y-0.5">
                                <p
                                  className={`text-xs font-semibold tabular-nums ${
                                    overdue ? 'text-red-700' : 'text-ink'
                                  }`}
                                >
                                  {formatSpanishDate(item.dueDate)}
                                </p>
                                {overdue && (
                                  <p className="text-[11px] font-semibold text-red-600">
                                    Fecha vencida
                                  </p>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {item.isPaid ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>Pagado</span>
                              </span>
                            ) : overdue ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>En mora</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                                <Clock className="w-4 h-4 shrink-0" />
                                <span>Falta por pagar</span>
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {isDeletingConfirm ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleConfirmDelete(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                                >
                                  {deletingId === item.id ? 'Eliminando...' : 'Confirmar'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-surface-secondary text-xs font-semibold text-ink cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleToggleRowStatus(item)}
                                  className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-surface-secondary disabled:opacity-50 text-xs font-semibold text-ink transition-colors cursor-pointer"
                                >
                                  {item.isPaid ? 'Marcar pendiente' : 'Marcar pagado'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => openEditModal(item)}
                                  aria-label={`Editar factura ${item.reference} de cédula ${item.cedula}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-surface-secondary text-brand text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Editar</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  aria-label={`Eliminar factura ${item.reference} de cédula ${item.cedula}`}
                                  className="p-1.5 rounded-lg border border-border-subtle hover:bg-red-50 text-red-600 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-2.5 bg-surface-secondary border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="tabular-nums">
                  Mostrando {filteredPayments.length} de {payments.length} registro(s)
                </span>
                <button
                  type="button"
                  onClick={() => setSubTab('registrar-lista')}
                  className="font-semibold text-brand hover:text-brand-hover hover:underline cursor-pointer"
                >
                  Ir a plantilla / exportar →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: REGISTRAR PERSONAS (INDIVIDUAL REGISTRATION FORM)        */}
      {/* =================================================================== */}
      {subTab === 'registrar-personas' && (
        <div className="max-w-3xl rounded-2xl border border-border-subtle bg-surface-secondary p-5 sm:p-7">
          <div className="mb-5">
            <h4 className="text-lg font-extrabold text-brand-dark">
              Registrar persona por persona
            </h4>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              Ingresa los datos de una factura o pago. Puedes registrar varias facturas para la
              misma cédula.
            </p>
          </div>

          {formLocalError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formLocalError}</span>
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pago-cedula"
                  className="block text-xs font-semibold text-ink mb-1"
                >
                  Número de cédula *
                </label>
                <input
                  id="pago-cedula"
                  type="text"
                  inputMode="numeric"
                  value={pCedula}
                  onChange={(e) => setPCedula(e.target.value.replace(/\D/g, '').slice(0, 15))}
                  placeholder="Ej. 1061700001"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm text-ink placeholder:text-ink-muted tabular-nums focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div>
                <label
                  htmlFor="pago-referencia"
                  className="block text-xs font-semibold text-ink mb-1"
                >
                  Referencia de pago *
                </label>
                <input
                  id="pago-referencia"
                  type="text"
                  maxLength={60}
                  value={pReference}
                  onChange={(e) => setPReference(e.target.value)}
                  placeholder="Ej. REF-2026-001"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div>
                <label
                  htmlFor="pago-valor"
                  className="block text-xs font-semibold text-ink mb-1"
                >
                  Valor a pagar
                </label>
                <input
                  id="pago-valor"
                  type="text"
                  maxLength={40}
                  value={pAmount}
                  onChange={(e) => setPAmount(e.target.value)}
                  placeholder="Ej. $150.000"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm text-ink placeholder:text-ink-muted tabular-nums focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div>
                <label
                  htmlFor="pago-concepto"
                  className="block text-xs font-semibold text-ink mb-1"
                >
                  Concepto
                </label>
                <input
                  id="pago-concepto"
                  type="text"
                  maxLength={160}
                  value={pConcept}
                  onChange={(e) => setPConcept(e.target.value)}
                  placeholder="Ej. Cuota de formación / Matrícula"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface border border-border-subtle text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <span className="block text-xs font-semibold text-ink mb-1.5">
                  Estado del pago *
                </span>
                <div className="flex items-center gap-1 p-1 bg-surface border border-border-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPIsPaid(false)}
                    className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      !pIsPaid
                        ? 'bg-amber-600 text-on-brand'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Falta por pagar
                  </button>
                  <button
                    type="button"
                    onClick={() => setPIsPaid(true)}
                    className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      pIsPaid
                        ? 'bg-emerald-700 text-on-brand'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Pagado
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="pago-fecha" className="text-xs font-semibold text-ink">
                    Fecha límite de pago
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={pNoDueDate}
                      onChange={(e) => {
                        setPNoDueDate(e.target.checked);
                        if (e.target.checked) setPDueDate('');
                      }}
                      className="w-3.5 h-3.5 rounded border-border-subtle accent-brand"
                    />
                    <span>Sin fecha de caducidad</span>
                  </label>
                </div>
                <input
                  id="pago-fecha"
                  type="date"
                  disabled={pNoDueDate}
                  value={pDueDate}
                  onChange={(e) => setPDueDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-surface border border-border-subtle text-sm text-ink disabled:bg-surface-secondary disabled:text-ink-muted focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={savingNew}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-brand text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{savingNew ? 'Guardando...' : 'Registrar persona'}</span>
              </button>

              <button
                type="button"
                onClick={resetCreateForm}
                className="px-4 py-2.5 rounded-lg border border-border-subtle bg-surface hover:bg-surface-secondary text-ink text-sm font-semibold transition-colors cursor-pointer"
              >
                Limpiar campos
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 3: REGISTRAR LISTA (TEMPLATE + BULK UPLOAD + EXPORT)        */}
      {/* =================================================================== */}
      {subTab === 'registrar-lista' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Download CSV Template */}
          <div className="rounded-2xl border border-border-subtle bg-surface-secondary p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-brand-dark">1. Descargar plantilla</h4>
                  <p className="text-xs text-ink-muted">plantilla_pagos_ulep.csv</p>
                </div>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">
                Usa esta plantilla oficial para llenar múltiples registros desde Excel o Google
                Sheets antes de subirlos.
              </p>

              <div className="rounded-xl bg-surface border border-border-subtle p-3.5 text-xs space-y-1.5 text-ink-muted">
                <p className="font-semibold text-brand-dark">Columnas del archivo:</p>
                <p>
                  <strong className="text-ink">cedula</strong>: solo dígitos (5 a 15 números)
                </p>
                <p>
                  <strong className="text-ink">referencia</strong>: código de referencia
                </p>
                <p>
                  <strong className="text-ink">valor</strong> y{' '}
                  <strong className="text-ink">concepto</strong>: opcionales
                </p>
                <p>
                  <strong className="text-ink">pagado</strong>: <code>SI</code> o <code>NO</code>
                </p>
                <p>
                  <strong className="text-ink">fecha_limite</strong>: <code>AAAA-MM-DD</code> o
                  vacío para sin caducidad
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDownloadTemplate}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-on-brand text-sm font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Descargar plantilla CSV</span>
            </button>
          </div>

          {/* Card 2: Upload Bulk CSV List */}
          <div className="rounded-2xl border border-border-subtle bg-surface-secondary p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-brand-dark">2. Subir lista CSV</h4>
                  <p className="text-xs text-ink-muted">Hasta 500 registros por carga</p>
                </div>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">
                Carga el archivo CSV diligenciado para crear nuevas facturas o actualizar las que
                coincidan en cédula y referencia en Firestore.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDropFile}
                onClick={() => !importing && fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !importing) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                  dragActive
                    ? 'border-brand bg-brand/5'
                    : 'border-border-subtle bg-surface hover:border-brand/60'
                }`}
              >
                <Upload className="w-6 h-6 text-brand mx-auto mb-2" />
                <p className="text-xs font-bold text-ink">
                  {importing
                    ? 'Subiendo registros a Firestore...'
                    : 'Arrastra tu archivo CSV aquí o haz clic'}
                </p>
                <p className="text-[11px] text-ink-muted mt-1">
                  Compatible con comas (,) y punto y coma (;)
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-brand text-sm font-semibold transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{importing ? 'Subiendo registros...' : 'Seleccionar archivo CSV'}</span>
            </button>
          </div>

          {/* Card 3: Export Payments CSV */}
          <div className="rounded-2xl border border-border-subtle bg-surface-secondary p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-brand-dark">3. Exportar registros</h4>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {payments.length} registro(s) en total
                  </p>
                </div>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">
                Descarga un reporte CSV con todos los pagos registrados o filtra únicamente el grupo
                que necesitas revisar.
              </p>

              <div className="space-y-2">
                <label
                  htmlFor="export-filter-select"
                  className="block text-xs font-semibold text-ink"
                >
                  Grupo a exportar
                </label>
                <select
                  id="export-filter-select"
                  value={exportFilter}
                  onChange={(e) => setExportFilter(e.target.value as PaymentFilterKey)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface border border-border-subtle text-xs sm:text-sm font-medium text-ink focus:outline-none focus:border-brand"
                >
                  <option value="todos">Todos los pagos ({counts.todos})</option>
                  <option value="pagado">Solo quienes pagaron ({counts.pagado})</option>
                  <option value="pendiente">Faltan por pagar ({counts.pendiente})</option>
                  <option value="mora">Solo en mora ({counts.mora})</option>
                  <option value="sin-fecha">Sin fecha de caducidad ({counts.sinFecha})</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={exportRows.length === 0}
              onClick={() => onExportCsv(exportRows, exportFilter)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-brand bg-surface hover:bg-brand hover:text-on-brand disabled:opacity-50 disabled:hover:bg-surface disabled:hover:text-brand text-brand text-sm font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exportar CSV ({exportRows.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* IN-PLACE EDIT MODAL FOR PAYMENT ROW                                 */}
      {/* =================================================================== */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Editar pago cédula ${editingItem.cedula}`}
          className="fixed inset-0 z-[60] bg-brand-dark/50 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-surface-secondary border-b border-border-subtle flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-brand tabular-nums">
                  Cédula {editingItem.cedula}
                </p>
                <h4 className="text-base font-extrabold text-brand-dark">
                  Editar datos de pago
                </h4>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Cerrar edición"
                className="p-1.5 rounded-lg text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4" noValidate>
              {editError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-pago-referencia"
                    className="block text-xs font-semibold text-ink mb-1"
                  >
                    Referencia de pago *
                  </label>
                  <input
                    id="edit-pago-referencia"
                    type="text"
                    maxLength={60}
                    value={editReference}
                    onChange={(e) => setEditReference(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-surface border border-border-subtle text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-pago-valor"
                    className="block text-xs font-semibold text-ink mb-1"
                  >
                    Valor a pagar
                  </label>
                  <input
                    id="edit-pago-valor"
                    type="text"
                    maxLength={40}
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-surface border border-border-subtle text-sm text-ink tabular-nums focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-pago-concepto"
                  className="block text-xs font-semibold text-ink mb-1"
                >
                  Concepto
                </label>
                <input
                  id="edit-pago-concepto"
                  type="text"
                  maxLength={160}
                  value={editConcept}
                  onChange={(e) => setEditConcept(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-surface border border-border-subtle text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-ink mb-1.5">
                  Estado del pago *
                </span>
                <div className="flex items-center gap-1 p-1 bg-surface-secondary border border-border-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => setEditIsPaid(false)}
                    className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      !editIsPaid
                        ? 'bg-amber-600 text-on-brand'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Falta por pagar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditIsPaid(true)}
                    className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      editIsPaid
                        ? 'bg-emerald-700 text-on-brand'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Pagado
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="edit-pago-fecha" className="text-xs font-semibold text-ink">
                    Fecha límite de pago
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editNoDueDate}
                      onChange={(e) => {
                        setEditNoDueDate(e.target.checked);
                        if (e.target.checked) setEditDueDate('');
                      }}
                      className="w-3.5 h-3.5 rounded border-border-subtle accent-brand"
                    />
                    <span>Sin fecha de caducidad</span>
                  </label>
                </div>
                <input
                  id="edit-pago-fecha"
                  type="date"
                  disabled={editNoDueDate}
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-surface border border-border-subtle text-sm text-ink disabled:bg-surface-secondary disabled:text-ink-muted focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div className="pt-3 border-t border-border-subtle flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={closeEditModal}
                  className="px-4 py-2 rounded-lg border border-border-subtle bg-surface hover:bg-surface-secondary text-ink text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 text-on-brand text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  {editSaving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
