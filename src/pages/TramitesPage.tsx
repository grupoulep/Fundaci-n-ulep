import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  HeartHandshake,
  FileCheck2,
  ReceiptText,
  HelpCircle,
  Mail,
  Phone,
  Clock,
  Search,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Download,
} from 'lucide-react';
import SiteLayout from '../components/SiteLayout';
import PqrsInlinePanel from '../components/PqrsInlinePanel';
import ErrorBoundary from '../components/ErrorBoundary';
import AdminPortalOverlay from '../components/AdminPortalOverlay';
import { FaqAccordionContent } from './PreguntasFrecuentesPage';
import { withBase } from '../security/paths';
import { getMediaData, getOrgData } from '../security/vault';
import { sanitizeExternalUrl } from '../security/security';
import {
  getPublicPaymentsByCedulaFromFirestore,
  getPublicPazYSalvosByCedulaFromFirestore,
  type PaymentRecord,
  type PazYSalvoRecord,
} from '../security/firestoreTramites';
import { downloadInvoicePdf } from '../utils/invoicePdf';

type TramitesPanelId =
  | 'consulta-pagos'
  | 'paz-y-salvo'
  | 'donaciones'
  | 'pqrs'
  | 'preguntas-frecuentes';

const VALID_PANELS = new Set<TramitesPanelId>([
  'consulta-pagos',
  'paz-y-salvo',
  'donaciones',
  'pqrs',
  'preguntas-frecuentes',
]);

const CEDULA_REGEX = /^[0-9]{5,15}$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

function formatSpanishDate(dateStr: string): string {
  if (!DATE_REGEX.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function getLocalTodayStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isInvoiceOverdue(item: PaymentRecord, todayStamp: string): boolean {
  return (
    !item.isPaid &&
    item.hasDueDate &&
    DATE_REGEX.test(item.dueDate) &&
    item.dueDate < todayStamp
  );
}

function PublicConsultaPagosPanel({
  emailAdmin,
  phoneMain,
  nit,
  addressShort,
  logoUrl,
}: {
  emailAdmin: string;
  phoneMain: string;
  nit: string;
  addressShort: string;
  logoUrl: string;
}) {
  const [cedulaInput, setCedulaInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchedCedula, setSearchedCedula] = useState<string | null>(null);
  const [results, setResults] = useState<PaymentRecord[]>([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  const todayStamp = getLocalTodayStamp();

  const handleDownloadInvoice = async (invoice: PaymentRecord) => {
    if (downloadingInvoiceId) return;
    setDownloadingInvoiceId(invoice.id);
    try {
      await downloadInvoicePdf({
        payment: invoice,
        dueDateFormatted:
          invoice.hasDueDate && invoice.dueDate
            ? formatSpanishDate(invoice.dueDate)
            : 'Sin fecha límite',
        nit,
        addressShort,
        emailAdmin,
        phoneMain,
        logoUrl,
      });
    } catch {
      setErrorMsg('No se pudo generar la factura en PDF. Intenta de nuevo.');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const handleLookup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanCedula = cedulaInput.replace(/\D/g, '');
    if (!CEDULA_REGEX.test(cleanCedula)) {
      setErrorMsg('Ingresa un número de cédula válido (solo dígitos, entre 5 y 15 números).');
      return;
    }

    setLoading(true);
    setSearchedCedula(cleanCedula);
    setResults([]);
    setSelectedInvoiceId(null);

    try {
      const payments = await getPublicPaymentsByCedulaFromFirestore(cleanCedula);
      setResults(payments);
    } catch {
      setErrorMsg(
        'No se pudieron consultar tus facturas en Firestore en este momento. Intenta de nuevo.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg sm:text-xl font-bold text-ink">Consulta de Pagos</h2>
        <p className="text-sm text-ink-muted">
          Verifica tus facturas registradas ingresando tu número de cédula.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="rounded-xl border border-border-subtle bg-surface-secondary p-4 sm:p-6 space-y-3"
        noValidate
      >
        <label htmlFor="consulta-cedula" className="block text-xs font-semibold text-ink">
          Número de cédula
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="consulta-cedula"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={cedulaInput}
            onKeyDown={(e) => {
              if (e.ctrlKey || e.metaKey || e.altKey) return;
              const allowedKeys = [
                'Backspace',
                'Delete',
                'Tab',
                'Enter',
                'Escape',
                'ArrowLeft',
                'ArrowRight',
                'Home',
                'End',
              ];
              if (!allowedKeys.includes(e.key) && !/^[0-9]$/.test(e.key)) {
                e.preventDefault();
              }
            }}
            onChange={(e) => setCedulaInput(e.target.value.replace(/\D/g, '').slice(0, 15))}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-surface border border-border-subtle text-base sm:text-sm text-ink placeholder:text-ink-muted tabular-nums focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-brand text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Search className="w-4 h-4 text-on-brand" />
            <span>{loading ? 'Consultando...' : 'Consultar pago'}</span>
          </button>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-red-700 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </p>
        )}
      </form>

      {searchedCedula && !loading && !errorMsg && (
        <div>
          {results.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="text-xs font-semibold text-ink-muted tabular-nums">
                  Facturas registradas · C.C.{' '}
                  <span className="text-ink font-bold">{searchedCedula}</span>
                </p>
                <p className="text-xs font-semibold text-brand tabular-nums">
                  {results.length} {results.length === 1 ? 'factura' : 'facturas'} · Selecciona una
                  para ver el detalle
                </p>
              </div>

              <div className="space-y-3">
                {results.map((item) => {
                  const isSelected = selectedInvoiceId === item.id;
                  const overdue = isInvoiceOverdue(item, todayStamp);
                  const isDownloading = downloadingInvoiceId === item.id;

                  return (
                    <div key={item.id} className="space-y-2.5">
                      {/* Long Full-Width Invoice Button */}
                      <button
                        type="button"
                        aria-expanded={isSelected}
                        onClick={() =>
                          setSelectedInvoiceId((prev) => (prev === item.id ? null : item.id))
                        }
                        className={`w-full text-left rounded-xl border px-4 sm:px-5 py-4 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isSelected
                            ? 'border-brand bg-brand/[0.04] ring-1 ring-brand/25 shadow-sm'
                            : 'border-border-subtle bg-surface hover:border-brand/60 hover:bg-surface-secondary/70 shadow-xs'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                              item.isPaid
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : overdue
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            <ReceiptText className="w-5 h-5" />
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm sm:text-base font-extrabold text-ink truncate">
                              Factura N.º <span className="tabular-nums">{item.reference}</span>
                            </p>
                            <p className="text-xs sm:text-sm text-ink-muted truncate">
                              {item.concept || 'Pago institucional Fundación ULEP'}
                            </p>
                            <p className="text-[11px] font-medium text-ink-muted tabular-nums">
                              {item.hasDueDate && item.dueDate
                                ? `Fecha límite: ${formatSpanishDate(item.dueDate)}`
                                : 'Sin fecha límite'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-border-subtle/70 shrink-0">
                          <div className="sm:text-right space-y-0.5">
                            {item.amount && (
                              <p className="text-sm sm:text-base font-extrabold text-brand tabular-nums">
                                {item.amount}
                              </p>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-bold ${
                                item.isPaid
                                  ? 'text-emerald-700'
                                  : overdue
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {item.isPaid ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              ) : overdue ? (
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {item.isPaid
                                  ? 'Pagado'
                                  : overdue
                                    ? 'En mora'
                                    : 'Pendiente por pagar'}
                              </span>
                            </span>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              isSelected ? 'text-brand' : 'text-ink-muted'
                            }`}
                          >
                            <span>{isSelected ? 'Ocultar' : 'Ver factura'}</span>
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-200 ${
                                isSelected ? 'rotate-180 text-brand' : ''
                              }`}
                            />
                          </span>
                        </div>
                      </button>

                      {/* Expanded Institutional Invoice Card */}
                      {isSelected && (
                        <div className="relative rounded-xl border border-border-subtle bg-surface shadow-sm overflow-hidden">
                          {!item.isPaid && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none select-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
                            >
                              <div className="-rotate-[20deg] border-4 border-red-600/20 rounded-xl px-6 sm:px-10 py-2 sm:py-3">
                                <span className="block text-4xl sm:text-6xl font-black uppercase tracking-[0.22em] text-red-600/[0.14] whitespace-nowrap">
                                  NO PAGO
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Top Institutional Invoice Band */}
                          <div aria-hidden="true" className="h-1.5 w-full bg-brand-gradient" />

                          {/* Invoice Header with Foundation Logo on the Left */}
                          <div className="p-5 sm:p-7 flex flex-col sm:flex-row sm:items-start justify-between gap-5 border-b border-dashed border-border-subtle">
                            <div className="flex items-center gap-4">
                              <img
                                src={logoUrl}
                                alt="Fundación ULEP"
                                className="h-14 sm:h-16 w-auto object-contain shrink-0"
                              />
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-sm sm:text-base font-extrabold text-ink tracking-tight">
                                  Fundación ULEP
                                </p>
                                <p className="text-xs font-medium text-ink-muted tabular-nums">
                                  NIT {nit}
                                </p>
                                <p className="text-xs text-ink-muted truncate">{addressShort}</p>
                              </div>
                            </div>

                            <div className="sm:text-right space-y-1.5">
                              <p className="text-[11px] font-bold uppercase tracking-widest text-ink-muted">
                                Factura / Comprobante
                              </p>
                              <p className="text-base sm:text-lg font-extrabold text-ink tabular-nums">
                                N.º {item.reference}
                              </p>
                              <div
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold uppercase tracking-wider ${
                                  item.isPaid
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                    : overdue
                                      ? 'border-red-300 bg-red-50 text-red-700'
                                      : 'border-amber-300 bg-amber-50 text-amber-700'
                                }`}
                              >
                                {item.isPaid ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : overdue ? (
                                  <AlertCircle className="w-3.5 h-3.5" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {item.isPaid
                                    ? 'Pagado'
                                    : overdue
                                      ? 'En mora'
                                      : 'Pendiente por pagar'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Billing Info Strip */}
                          <div className="px-5 sm:px-7 py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-surface-secondary/50 border-b border-border-subtle">
                            <div>
                              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                                Documento del titular
                              </p>
                              <p className="mt-1 text-base font-extrabold text-ink tabular-nums">
                                C.C. {item.cedula}
                              </p>
                            </div>

                            <div className="sm:text-right">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                                Fecha límite de pago
                              </p>
                              <p className="mt-1 font-bold text-ink">
                                {item.hasDueDate && item.dueDate
                                  ? formatSpanishDate(item.dueDate)
                                  : 'Sin fecha límite'}
                              </p>
                            </div>
                          </div>

                          {/* Invoice Line Items Table */}
                          <div className="px-5 sm:px-7 py-5">
                            <div className="grid grid-cols-12 pb-2.5 border-b border-border-subtle text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                              <span className="col-span-8">Concepto</span>
                              <span className="col-span-4 text-right">Valor</span>
                            </div>

                            <div className="grid grid-cols-12 items-center py-4 border-b border-dashed border-border-subtle gap-2">
                              <div className="col-span-8 min-w-0">
                                <p className="text-sm font-semibold text-ink">
                                  {item.concept || 'Pago institucional Fundación ULEP'}
                                </p>
                                <p className="text-xs text-ink-muted tabular-nums mt-0.5">
                                  Ref. {item.reference}
                                </p>
                              </div>
                              <div className="col-span-4 text-right">
                                <p className="text-sm sm:text-base font-bold text-ink tabular-nums">
                                  {item.amount || '—'}
                                </p>
                              </div>
                            </div>

                            {/* Invoice Total Row */}
                            <div className="pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                              <p className="text-xs text-ink-muted">
                                Soporte: {emailAdmin} · Tel. {phoneMain}
                              </p>

                              {item.amount && (
                                <div className="sm:text-right">
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                                    {item.isPaid ? 'Total cancelado' : 'Total pendiente'}
                                  </p>
                                  <p className="mt-0.5 text-xl sm:text-2xl font-extrabold text-brand tabular-nums">
                                    {item.amount}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Invoice Download Action Bar */}
                          <div className="relative z-20 px-5 sm:px-7 py-3.5 bg-surface-secondary/70 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-ink-muted">
                              Comprobante descargable en formato PDF
                            </p>
                            <button
                              type="button"
                              onClick={() => void handleDownloadInvoice(item)}
                              disabled={isDownloading}
                              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-brand text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Download className="w-4 h-4 text-on-brand" />
                              <span>
                                {isDownloading ? 'Generando PDF...' : 'Descargar factura'}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border-subtle bg-surface-secondary p-6 text-center space-y-2">
              <p className="text-sm font-bold text-ink">
                No se encontraron facturas registradas para la cédula {searchedCedula}.
              </p>
              <p className="text-xs text-ink-muted">
                Si consideras que debes tener un registro activo, comunícate con nuestra área
                administrativa al teléfono {phoneMain} o al correo {emailAdmin}.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-2">
        <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Mail className="w-4 h-4 text-brand" />
            Correo administrativo
          </div>
          <a
            href={`mailto:${emailAdmin}`}
            className="mt-1 block text-xs text-brand hover:text-brand-hover hover:underline break-all"
          >
            {emailAdmin}
          </a>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Phone className="w-4 h-4 text-brand" />
            Teléfono de atención
          </div>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">{phoneMain}</p>
        </div>
      </div>
    </div>
  );
}

function PublicPazYSalvoPanel({
  emailAdmin,
  phoneMain,
}: {
  emailAdmin: string;
  phoneMain: string;
}) {
  const [cedulaInput, setCedulaInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchedCedula, setSearchedCedula] = useState<string | null>(null);
  const [items, setItems] = useState<PazYSalvoRecord[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanCedula = cedulaInput.replace(/\D/g, '');
    if (!CEDULA_REGEX.test(cleanCedula)) {
      setErrorMsg('Ingresa un número de cédula válido (solo dígitos, entre 5 y 15 números).');
      return;
    }

    setLoading(true);
    setSearchedCedula(cleanCedula);
    setItems([]);
    setExpandedId(null);

    try {
      const results = await getPublicPazYSalvosByCedulaFromFirestore(cleanCedula);
      setItems(results);
    } catch {
      setErrorMsg('No se pudo consultar tu Paz y Salvo en este momento. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg sm:text-xl font-bold text-ink">Paz y Salvo</h2>
        <p className="text-sm text-ink-muted">
          Consulta y descarga tus certificados por número de cédula.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="rounded-xl border border-border-subtle bg-surface-secondary p-4 sm:p-6 space-y-3"
        noValidate
      >
        <label
          htmlFor="consulta-paz-cedula"
          className="block text-xs font-semibold text-ink"
        >
          Número de cédula
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="consulta-paz-cedula"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={cedulaInput}
            onKeyDown={(e) => {
              if (e.ctrlKey || e.metaKey || e.altKey) return;
              const allowedKeys = [
                'Backspace',
                'Delete',
                'Tab',
                'Enter',
                'Escape',
                'ArrowLeft',
                'ArrowRight',
                'Home',
                'End',
              ];
              if (!allowedKeys.includes(e.key) && !/^[0-9]$/.test(e.key)) {
                e.preventDefault();
              }
            }}
            onChange={(e) => setCedulaInput(e.target.value.replace(/\D/g, '').slice(0, 15))}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-surface border border-border-subtle text-base sm:text-sm text-ink placeholder:text-ink-muted tabular-nums focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-on-brand text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Search className="w-4 h-4 text-on-brand" />
            <span>{loading ? 'Consultando...' : 'Consultar Paz y Salvo'}</span>
          </button>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-red-700 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </p>
        )}
      </form>

      {searchedCedula && !loading && !errorMsg && (
        <div className="space-y-4">
          {items.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <p className="text-xs font-semibold text-ink-muted">Documento consultado</p>
                  <p className="text-base font-extrabold text-ink tabular-nums">
                    C.C. {searchedCedula}
                  </p>
                </div>
                <p className="text-xs font-semibold text-brand tabular-nums">
                  {items.length}{' '}
                  {items.length === 1 ? 'certificado disponible' : 'certificados disponibles'}
                </p>
              </div>

              <div className="space-y-3">
                {items.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const safeHref = sanitizeExternalUrl(item.downloadUrl);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-border-subtle bg-surface overflow-hidden transition-colors"
                    >
                      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs font-semibold text-brand tabular-nums">
                            Registro N.º {item.registrationNumber}
                          </p>
                          <h3 className="text-base font-bold text-ink">{item.name}</h3>
                          {item.description && (
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                              aria-expanded={isExpanded}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-brand transition-colors cursor-pointer pt-0.5"
                            >
                              <span>
                                {isExpanded ? 'Ocultar descripción' : 'Ver descripción'}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {safeHref !== '#' && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-on-brand text-xs sm:text-sm font-semibold transition-colors shrink-0 whitespace-nowrap"
                          >
                            <Download className="w-4 h-4 text-on-brand" />
                            <span>Descargar Paz y Salvo</span>
                          </a>
                        )}
                      </div>

                      {item.description && isExpanded && (
                        <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-border-subtle bg-surface-secondary text-xs sm:text-sm text-ink-muted leading-relaxed">
                          {item.description}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-border-subtle bg-surface-secondary p-6 text-center space-y-2">
              <p className="text-sm font-bold text-ink">
                No se encontraron certificados de Paz y Salvo para la cédula {searchedCedula}.
              </p>
              <p className="text-xs text-ink-muted">
                Si consideras que debes tener un paz y salvo disponible, comunícate con nuestra
                área administrativa al teléfono {phoneMain} o al correo {emailAdmin}.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-2">
        <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Mail className="w-4 h-4 text-brand" />
            Correo de soporte
          </div>
          <a
            href={`mailto:${emailAdmin}`}
            className="mt-1 block text-xs text-brand hover:text-brand-hover hover:underline break-all"
          >
            {emailAdmin}
          </a>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Phone className="w-4 h-4 text-brand" />
            Línea de atención
          </div>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">{phoneMain}</p>
        </div>
      </div>
    </div>
  );
}

export default function TramitesPage() {
  const media = getMediaData();
  const org = getOrgData();
  const [activePanel, setActivePanel] = useState<TramitesPanelId>('consulta-pagos');
  const [adminOpen, setAdminOpen] = useState(false);
  const panelContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, '') as TramitesPanelId;
      if (VALID_PANELS.has(hash)) {
        setActivePanel(hash);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const handleSelectPanel = (
    e: React.MouseEvent<HTMLAnchorElement>,
    panelId: TramitesPanelId
  ) => {
    e.preventDefault();
    setActivePanel(panelId);
    window.history.replaceState(null, '', `#${panelId}`);
  };

  const serviceTabs: {
    id: TramitesPanelId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'consulta-pagos', label: 'Pagos', icon: ReceiptText },
    { id: 'paz-y-salvo', label: 'Paz y Salvo', icon: FileCheck2 },
    { id: 'donaciones', label: 'Donaciones', icon: HeartHandshake },
    { id: 'pqrs', label: 'PQRS', icon: FileText },
    { id: 'preguntas-frecuentes', label: 'Preguntas', icon: HelpCircle }
  ];

  return (
    <SiteLayout>
      <main className="relative overflow-hidden w-full flex-1 bg-surface-secondary">
        <img
          src={withBase(media.patternBg)}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:block absolute left-0 top-1/2 -translate-y-1/2 h-[125%] w-auto max-w-none object-contain opacity-[0.08] mix-blend-multiply"
        />
        <img
          src={withBase(media.patternBg)}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 h-[125%] w-auto max-w-none object-contain -scale-x-100 opacity-[0.08] mix-blend-multiply"
        />
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-14">
          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-9">
            <h1 className="text-[1.75rem] leading-tight sm:text-4xl font-extrabold text-ink tracking-tight text-balance">
              Trámites <span className="text-brand">y</span> Servicios en Línea
            </h1>
            <div
              aria-hidden="true"
              className="w-12 sm:w-16 h-1 rounded-full bg-brand-gradient mx-auto mt-3"
            />
            <p className="text-sm sm:text-base text-ink-muted mt-3 leading-relaxed">
              Gestiona tus solicitudes institucionales desde un solo espacio.{' '}
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="text-xs font-semibold text-brand hover:text-brand-hover transition-colors cursor-pointer bg-transparent border-0 p-0 align-baseline"
              >
                login
              </button>
            </p>
          </div>

          {/* Unified Minimalist Tabbed Workspace */}
          <div
            ref={panelContainerRef}
            className="w-full rounded-2xl border border-border-subtle bg-surface overflow-hidden shadow-sm"
          >
            {/* Integrated Minimalist Tabs */}
            <nav
              aria-label="Servicios en línea"
              className="grid grid-cols-2 sm:grid-cols-5 bg-surface-secondary border-b border-border-subtle"
            >
              {serviceTabs.map(({ id, label, icon: Icon }, idx) => {
                const isActive = activePanel === id;
                const isLastOddMobile = idx === serviceTabs.length - 1;
                return (
                  <a
                    key={id}
                    id={id}
                    href={`#${id}`}
                    onClick={(e) => handleSelectPanel(e, id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center justify-center gap-2 min-h-[54px] sm:min-h-[64px] px-3 sm:px-4 text-xs sm:text-sm transition-all cursor-pointer border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${
                      isLastOddMobile ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      isActive
                        ? 'bg-surface text-brand border-b-brand font-bold'
                        : 'border-b-transparent text-ink-muted hover:text-ink hover:bg-surface/60 font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? 'text-brand' : 'text-ink-muted'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </a>
                );
              })}
            </nav>

            {/* Spacious Active Panel Inside the Same Container */}
            <div className="p-5 sm:p-10 lg:p-12 min-h-[420px] sm:min-h-[500px]">
              {activePanel === 'consulta-pagos' && (
                <ErrorBoundary>
                  <PublicConsultaPagosPanel
                    emailAdmin={org.emailAdmin}
                    phoneMain={org.phoneMain}
                    nit={org.nit}
                    addressShort={org.addressShort}
                    logoUrl={withBase(media.logoPrimary)}
                  />
                </ErrorBoundary>
              )}

              {activePanel === 'paz-y-salvo' && (
                <ErrorBoundary>
                  <PublicPazYSalvoPanel
                    emailAdmin={org.emailAdmin}
                    phoneMain={org.phoneMain}
                  />
                </ErrorBoundary>
              )}

              {activePanel === 'donaciones' && (
                <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  {/* Donations QR Code Card */}
                  <div className="lg:col-span-5 flex flex-col items-center gap-3">
                    <div className="w-full max-w-[310px] rounded-2xl border border-border-subtle bg-white p-2 shadow-sm overflow-hidden">
                      <img
                        src={withBase('/assets/aistudio/IMG_1797019804416_3f542513.png')}
                        alt="Código QR Bold Bre-B para donaciones a la Fundación ULEP (@bold902050377)"
                        className="w-full h-auto rounded-xl object-contain block"
                      />
                    </div>
                    <a
                      href={withBase('/assets/aistudio/IMG_1797019804416_3f542513.png')}
                      download="QR_Donaciones_Fundacion_ULEP.png"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-border-subtle bg-surface-secondary hover:bg-surface text-xs font-semibold text-ink hover:text-brand transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-brand" />
                      <span>Descargar QR</span>
                    </a>
                  </div>

                  {/* Minimalist Details & Contact Channels */}
                  <div className="lg:col-span-7 space-y-6">
                    <div className="space-y-1.5">
                      <h2 className="text-xl sm:text-2xl font-bold text-ink">Donaciones</h2>
                      <p className="text-sm text-ink-muted leading-relaxed">
                        Escanea el código QR desde la app de tu banco para realizar tu aporte
                        educativo o contáctanos para emitir tu certificado de donación.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4 sm:p-5 sm:col-span-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                          <Mail className="w-4 h-4 text-brand" />
                          Correo administrativo
                        </div>
                        <a
                          href={`mailto:${org.emailAdmin}`}
                          className="mt-1.5 block text-sm text-brand hover:text-brand-hover hover:underline break-all"
                        >
                          {org.emailAdmin}
                        </a>
                      </div>

                      <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4 sm:p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                          <Phone className="w-4 h-4 text-brand" />
                          Teléfono
                        </div>
                        <p className="mt-1.5 text-sm text-ink-muted tabular-nums">
                          {org.phoneMain}
                        </p>
                      </div>

                      <div className="rounded-xl border border-border-subtle bg-surface-secondary p-4 sm:p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                          <Clock className="w-4 h-4 text-brand" />
                          Horario
                        </div>
                        <p className="mt-1.5 text-sm text-ink-muted">{org.schedule}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activePanel === 'pqrs' && <PqrsInlinePanel />}

              {activePanel === 'preguntas-frecuentes' && (
                <div className="max-w-4xl mx-auto space-y-6">
                  <div className="space-y-1">
                    <h2 className="text-lg sm:text-xl font-bold text-ink">Preguntas Frecuentes</h2>
                    <p className="text-sm text-ink-muted">
                      Respuestas rápidas sobre programas, certificados y canales oficiales.
                    </p>
                  </div>
                  <FaqAccordionContent />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <ErrorBoundary>
        <AdminPortalOverlay
          isOpen={adminOpen}
          onClose={() => setAdminOpen(false)}
        />
      </ErrorBoundary>
    </SiteLayout>
  );
}
