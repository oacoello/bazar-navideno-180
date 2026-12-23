import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckSquare,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  Search,
  Square,
  Upload,
} from 'lucide-react';
import { fetchSales } from '../services/api';
import { SaleRecord } from '../types';
import { formatLempiras } from '../utils/format';
import { downloadTicketPng, getPaymentBadge } from '../utils/ticketCanvas';

const PIN_SESSION_KEY = 'bazar_admin_pin';

type PrintFormat = 'letter' | 'thermal';

interface TicketsAdminProps {
  onBackToStore: () => void;
  onGoToUpload?: () => void;
}

export function TicketsAdmin({
  onBackToStore,
  onGoToUpload,
}: TicketsAdminProps) {
  const [pin, setPin] = useState(
    () => sessionStorage.getItem(PIN_SESSION_KEY) || ''
  );
  const [pinInput, setPinInput] = useState('');
  const [authenticated, setAuthenticated] = useState(false);

  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [printFormat, setPrintFormat] = useState<PrintFormat>('letter');
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);

  const loadSales = useCallback(async (adminPin: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSales(adminPin);
      setSales(result.sales);
      setIsDemo(result.isDemo);
      setAuthenticated(true);
      sessionStorage.setItem(PIN_SESSION_KEY, adminPin);
    } catch (err) {
      setAuthenticated(false);
      sessionStorage.removeItem(PIN_SESSION_KEY);
      setError(
        err instanceof Error ? err.message : 'No se pudieron cargar las ventas.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (pin) {
      loadSales(pin);
    }
  }, [pin, loadSales]);

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;
    setPin(cleaned);
    loadSales(cleaned);
  };

  const statuses = useMemo(() => {
    const unique = Array.from(
      new Set(sales.map((s) => s.paymentStatus).filter(Boolean))
    );
    return ['Todos', ...unique];
  }, [sales]);

  const filteredSales = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sales.filter((s) => {
      if (statusFilter !== 'Todos' && s.paymentStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          s.orderId,
          s.customerName,
          s.customerPhone,
          s.itemIds,
          s.itemsSummary,
          s.bacAccountUsed,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sales, searchQuery, statusFilter]);

  const allVisibleSelected =
    filteredSales.length > 0 &&
    filteredSales.every((s) => selectedIds.has(s.orderId));

  const toggleSelect = (orderId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        filteredSales.forEach((s) => next.delete(s.orderId));
      } else {
        filteredSales.forEach((s) => next.add(s.orderId));
      }
      return next;
    });
  };

  const salesToPrint = useMemo(() => {
    if (singlePrintId) {
      return sales.filter((s) => s.orderId === singlePrintId);
    }
    if (selectedIds.size > 0) {
      return filteredSales.filter((s) => selectedIds.has(s.orderId));
    }
    return filteredSales;
  }, [sales, filteredSales, selectedIds, singlePrintId]);

  const handlePrintSelected = () => {
    setSinglePrintId(null);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handlePrintSingle = (orderId: string) => {
    setSinglePrintId(orderId);
    setTimeout(() => {
      window.print();
      setSinglePrintId(null);
    }, 100);
  };

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#2D6A4A] p-4">
        <div className="w-full max-w-sm rounded-3xl border border-[#FFF3A9]/35 bg-[#ECEAD9] p-7 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#071A2F] text-[#FFF3A9]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold text-[#071A2F]">
            Tickets de Venta
          </h1>
          <p className="mt-1.5 text-sm text-[#071A2F]/75">
            Ingresa el PIN de administrador para ver e imprimir las etiquetas.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN"
              className="w-full rounded-xl border border-[#071A2F]/20 bg-white px-4 py-3 text-center text-lg font-bold tracking-widest text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none focus:ring-2 focus:ring-[#2D6A4A]/20"
            />
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#D90D0D]/30 bg-[#D90D0D]/10 p-3 text-left text-xs font-medium text-[#D90D0D]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2D6A4A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#2D6A4A]/90 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verificando...
                </>
              ) : (
                'Entrar'
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToStore}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#071A2F]/70 hover:text-[#071A2F] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a la tienda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#ECEAD9] text-[#071A2F]">
      {/* Barra superior (oculta al imprimir) */}
      <header className="no-print sticky top-0 z-20 border-b border-[#071A2F]/10 bg-[#2D6A4A] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF3A9]/35 bg-white/15 px-3 py-1.5 text-xs font-semibold text-[#FFF3A9] hover:bg-[#FFF3A9] hover:text-[#071A2F] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Tienda
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-[#FFF3A9] sm:text-xl">
                Generador de Tickets
              </h1>
              <p className="text-[11px] text-[#ECEAD9]/80">
                {sales.length} {sales.length === 1 ? 'venta' : 'ventas'}{' '}
                registradas{isDemo ? ' (modo demo)' : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onGoToUpload && (
              <button
                type="button"
                onClick={onGoToUpload}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF3A9]/35 bg-white/15 px-3 py-1.5 text-xs font-semibold text-[#FFF3A9] hover:bg-[#FFF3A9] hover:text-[#071A2F] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Subir artículo</span>
              </button>
            )}

            <select
              value={printFormat}
              onChange={(e) => setPrintFormat(e.target.value as PrintFormat)}
              className="rounded-full border border-[#FFF3A9]/35 bg-[#ECEAD9] px-3 py-1.5 text-xs font-semibold text-[#071A2F] cursor-pointer"
            >
              <option value="letter">Hoja Carta (4 por hoja)</option>
              <option value="thermal">Ticket Térmico 80mm</option>
            </select>

            <button
              type="button"
              onClick={handlePrintSelected}
              disabled={salesToPrint.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3A9] px-4 py-1.5 text-xs font-bold text-[#071A2F] hover:bg-white disabled:opacity-50 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>
                Imprimir{' '}
                {selectedIds.size > 0
                  ? `(${selectedIds.size})`
                  : `todos (${filteredSales.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => loadSales(pin)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF3A9]/35 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Controles de búsqueda y selección (ocultos al imprimir) */}
      <div className="no-print mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#071A2F]/10 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#071A2F]/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por cliente, teléfono, ID o artículo..."
              className="w-full rounded-full border border-[#071A2F]/15 bg-[#ECEAD9]/50 py-2 pl-9 pr-4 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-[#071A2F]/15 bg-[#ECEAD9]/60 px-3 py-2 text-xs font-semibold text-[#071A2F] cursor-pointer"
            >
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleSelectAllVisible}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#071A2F]/15 bg-white px-3 py-2 text-xs font-semibold text-[#071A2F] hover:bg-[#ECEAD9] cursor-pointer"
            >
              {allVisibleSelected ? (
                <CheckSquare className="h-4 w-4 text-[#2D6A4A]" />
              ) : (
                <Square className="h-4 w-4 text-[#071A2F]/50" />
              )}
              <span>
                {allVisibleSelected ? 'Quitar selección' : 'Seleccionar todos'}
              </span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-[#D90D0D]/30 bg-[#D90D0D]/10 p-3 text-xs font-medium text-[#D90D0D]">
            {error}
          </div>
        )}
      </div>

      {/* Lista visual de tickets (pantalla) */}
      <main className="no-print mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {loading && sales.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[#2D6A4A]" />
            <p className="mt-2 text-sm text-[#071A2F]/70">Cargando ventas...</p>
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="rounded-3xl border border-[#071A2F]/10 bg-white p-10 text-center text-sm text-[#071A2F]/65">
            No se encontraron ventas con esos filtros.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredSales.map((sale) => {
              const badge = getPaymentBadge(sale);
              const isSelected = selectedIds.has(sale.orderId);
              const items = sale.itemsSummary
                .split('|')
                .map((s) => s.trim())
                .filter(Boolean);

              return (
                <article
                  key={sale.orderId}
                  className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-xs transition ${
                    isSelected ? 'border-[#2D6A4A]' : 'border-[#071A2F]/15'
                  }`}
                >
                  {/* Encabezado de tarjeta */}
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#071A2F]/20 bg-[#ECEAD9]/50 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSelect(sale.orderId)}
                      className="flex items-center gap-2 text-left cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-5 w-5 text-[#2D6A4A]" />
                      ) : (
                        <Square className="h-5 w-5 text-[#071A2F]/40" />
                      )}
                      <div>
                        <span className="block text-sm font-bold text-[#071A2F]">
                          {sale.orderId}
                        </span>
                        <span className="block text-[11px] text-[#071A2F]/60">
                          {sale.timestamp}
                        </span>
                      </div>
                    </button>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase text-white ${
                        badge.isCash
                          ? 'bg-[#D90D0D]'
                          : badge.isMixed
                            ? 'bg-[#071A2F]'
                            : 'bg-[#2D6A4A]'
                      }`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* Cuerpo tipo ticket */}
                  <div className="flex-1 p-4 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-[#071A2F]">
                          {sale.customerName}
                        </p>
                        <p className="text-xs font-medium text-[#071A2F]/75">
                          Tel / WhatsApp: {sale.customerPhone}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#ECEAD9] px-2.5 py-0.5 text-[11px] font-semibold text-[#071A2F]">
                        {sale.paymentStatus}
                      </span>
                    </div>

                    <p className="mt-2 rounded-lg bg-[#ECEAD9]/60 px-2.5 py-1.5 text-[11px] text-[#071A2F]/80">
                      {sale.bacAccountUsed}
                    </p>

                    <ul className="mt-3 space-y-1 text-xs text-[#071A2F]">
                      {items.map((item, idx) => (
                        <li key={idx} className="font-medium">
                          • {item}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1.5 text-[11px] text-[#071A2F]/55">
                      IDs: {sale.itemIds}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-[#071A2F]/15 pt-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#071A2F]/60">
                        Total
                      </span>
                      <span
                        className={`text-xl font-extrabold ${
                          badge.isCash ? 'text-[#D90D0D]' : 'text-[#071A2F]'
                        }`}
                      >
                        {formatLempiras(sale.total)}
                      </span>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#071A2F]/10 bg-[#ECEAD9]/30 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => downloadTicketPng(sale)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2D6A4A] px-3 py-2 text-xs font-bold text-white hover:bg-[#2D6A4A]/90 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Descargar PNG
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePrintSingle(sale.orderId)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#071A2F] px-3 py-2 text-xs font-bold text-[#FFF3A9] hover:bg-[#071A2F]/90 cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Imprimir
                    </button>

                    {sale.receiptUrl.startsWith('http') && (
                      <a
                        href={sale.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-[#071A2F]/15 bg-white px-3 py-2 text-xs font-semibold text-[#071A2F] hover:bg-[#ECEAD9]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Comprobante
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Versión exclusiva para impresión */}
      <section
        className={`print-tickets-sheet hidden ${
          printFormat === 'thermal' ? 'print-thermal' : 'print-grid-letter'
        }`}
      >
        {salesToPrint.map((sale) => {
          const badge = getPaymentBadge(sale);
          const items = sale.itemsSummary
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean);

          return (
            <div
              key={`print-${sale.orderId}`}
              className="print-ticket-card rounded-xl p-4 text-black"
            >
              <div className="text-center">
                <p className="text-sm font-extrabold tracking-wide">
                  180° BAZAR NAVIDEÑO
                </p>
                <p className="text-xs font-bold">{sale.orderId}</p>
                <p className="text-[10px] text-gray-600">{sale.timestamp}</p>
              </div>

              <div className="my-2 rounded-md border border-black px-2 py-1 text-center">
                <p className="text-[11px] font-extrabold">{badge.label}</p>
                <p className="text-[10px]">Estado: {sale.paymentStatus}</p>
              </div>

              <div className="text-xs">
                <p className="font-bold">{sale.customerName}</p>
                <p>Tel: {sale.customerPhone}</p>
                <p className="mt-0.5 text-[10px] text-gray-700">
                  {sale.bacAccountUsed}
                </p>
              </div>

              <hr className="my-2 border-dashed border-black" />

              <ul className="space-y-0.5 text-[11px]">
                {items.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
              <p className="mt-1 text-[10px] text-gray-700">
                IDs: {sale.itemIds}
              </p>

              <hr className="my-2 border-black" />

              <div className="flex items-center justify-between text-sm font-extrabold">
                <span>TOTAL</span>
                <span>{formatLempiras(sale.total)}</span>
              </div>

              <p className="mt-2 text-center text-[10px]">
                ¡Gracias por apoyar el Campamento 180! · @180comayagua
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
