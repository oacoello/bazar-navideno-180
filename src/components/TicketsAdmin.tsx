import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Lock,
  MapPin,
  Package,
  Pencil,
  Printer,
  RefreshCw,
  Save,
  Search,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { BAC_ACCOUNTS } from '../config';
import { fetchProducts, fetchSales, updateSale } from '../services/api';
import { Product, SaleRecord } from '../types';
import { formatLempiras } from '../utils/format';
import { downloadTicketPng, getPaymentBadge } from '../utils/ticketCanvas';
import { SmartImage } from './SmartImage';

interface ResolvedSaleItem {
  key: string;
  id: string;
  summary: string;
  product?: Product;
}

function resolveSaleItems(
  sale: SaleRecord,
  productsById: Map<string, Product>
): ResolvedSaleItem[] {
  const ids = sale.itemIds
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const summaryItems = sale.itemsSummary
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const count = Math.max(ids.length, summaryItems.length);
  const result: ResolvedSaleItem[] = [];
  for (let i = 0; i < count; i++) {
    const id = ids[i] || '';
    const summary = summaryItems[i] || '';
    const product = id ? productsById.get(id.toUpperCase()) : undefined;
    result.push({
      key: `${id || 'item'}-${i}`,
      id,
      summary:
        summary ||
        (product ? `${product.name} (${formatLempiras(product.price)})` : id),
      product,
    });
  }
  return result;
}

const PIN_SESSION_KEY = 'bazar_admin_pin';

const PAYMENT_STATUS_OPTIONS = [
  'Pendiente de verificar',
  'Pendiente (Efectivo)',
  'Verificado',
  'Rechazado',
];

type PrintFormat = 'letter' | 'thermal';
type DeliveryFilter = 'todos' | 'pendientes' | 'entregados';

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
  const [products, setProducts] = useState<Product[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [viewingSaleId, setViewingSaleId] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryFilter>('todos');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [printFormat, setPrintFormat] = useState<PrintFormat>('letter');
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);

  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editCustomerPhone, setEditCustomerPhone] = useState('');
  const [editBacAccount, setEditBacAccount] = useState('');
  const [editItemIds, setEditItemIds] = useState('');
  const [editItemsText, setEditItemsText] = useState('');
  const [editTotal, setEditTotal] = useState('');
  const [editReceiptUrl, setEditReceiptUrl] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] = useState('');
  const [editDelivered, setEditDelivered] = useState(false);
  const [editDeliveryLocation, setEditDeliveryLocation] = useState('');
  const [editDeliveryNotes, setEditDeliveryNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const loadSales = useCallback(async (adminPin: string) => {
    setLoading(true);
    setError(null);
    try {
      const [result, catalogResult] = await Promise.all([
        fetchSales(adminPin),
        fetchProducts().catch(() => null),
      ]);
      setSales(result.sales);
      if (catalogResult) {
        setProducts(catalogResult.products);
      }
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

  const productsById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) {
      map.set(p.id.trim().toUpperCase(), p);
    }
    return map;
  }, [products]);

  const viewingSale = useMemo(
    () => (viewingSaleId ? sales.find((s) => s.orderId === viewingSaleId) ?? null : null),
    [sales, viewingSaleId]
  );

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
      if (deliveryFilter === 'pendientes' && s.delivered) {
        return false;
      }
      if (deliveryFilter === 'entregados' && !s.delivered) {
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
          s.deliveryLocation,
          s.deliveryNotes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sales, searchQuery, statusFilter, deliveryFilter]);

  const stats = useMemo(() => {
    const deliveredCount = sales.filter((s) => s.delivered).length;
    const pendingCount = sales.length - deliveredCount;
    const filteredTotal = filteredSales.reduce((sum, s) => sum + s.total, 0);
    return {
      totalCount: sales.length,
      deliveredCount,
      pendingCount,
      filteredTotal,
    };
  }, [sales, filteredSales]);

  const openEditModal = (sale: SaleRecord) => {
    setEditingSale(sale);
    setEditCustomerName(sale.customerName);
    setEditCustomerPhone(sale.customerPhone);
    setEditBacAccount(sale.bacAccountUsed);
    setEditItemIds(sale.itemIds);
    setEditItemsText(
      sale.itemsSummary
        .split('|')
        .map((line) => line.trim())
        .filter(Boolean)
        .join('\n')
    );
    setEditTotal(String(sale.total));
    setEditReceiptUrl(sale.receiptUrl);
    setEditPaymentStatus(sale.paymentStatus);
    setEditDelivered(sale.delivered);
    setEditDeliveryLocation(sale.deliveryLocation);
    setEditDeliveryNotes(sale.deliveryNotes);
    setEditError(null);
  };

  const closeEditModal = () => {
    if (savingEdit) return;
    setEditingSale(null);
    setEditError(null);
  };

  const handleToggleDelivered = async (sale: SaleRecord) => {
    setError(null);
    setTogglingIds((prev) => {
      const next = new Set(prev);
      next.add(sale.orderId);
      return next;
    });

    try {
      const res = await updateSale({
        pin,
        orderId: sale.orderId,
        customerName: sale.customerName,
        customerPhone: sale.customerPhone,
        bacAccountUsed: sale.bacAccountUsed,
        itemIds: sale.itemIds,
        itemsSummary: sale.itemsSummary,
        total: sale.total,
        receiptUrl: sale.receiptUrl,
        paymentStatus: sale.paymentStatus,
        delivered: !sale.delivered,
        deliveryLocation: sale.deliveryLocation,
        deliveryNotes: sale.deliveryNotes,
      });

      if (!res.ok || !res.sale) {
        setError(res.message || 'No se pudo actualizar el estado de entrega.');
        return;
      }

      const updatedSale = res.sale;
      setSales((prev) =>
        prev.map((s) =>
          s.orderId === sale.orderId
            ? { ...updatedSale, timestamp: updatedSale.timestamp || s.timestamp }
            : s
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el estado de entrega.'
      );
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(sale.orderId);
        return next;
      });
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSale) return;

    const cleanedName = editCustomerName.trim();
    if (!cleanedName) {
      setEditError('El nombre del cliente es obligatorio.');
      return;
    }

    const parsedTotal = Number(editTotal);
    if (Number.isNaN(parsedTotal) || parsedTotal < 0) {
      setEditError('Ingresa un total válido (0 o mayor).');
      return;
    }

    const itemsSummary = editItemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join(' | ');

    setSavingEdit(true);
    setEditError(null);

    try {
      const res = await updateSale({
        pin,
        orderId: editingSale.orderId,
        customerName: cleanedName,
        customerPhone: editCustomerPhone.trim(),
        bacAccountUsed: editBacAccount.trim(),
        itemIds: editItemIds.trim(),
        itemsSummary,
        total: parsedTotal,
        receiptUrl: editReceiptUrl.trim(),
        paymentStatus: editPaymentStatus.trim() || 'Pendiente de verificar',
        delivered: editDelivered,
        deliveryLocation: editDeliveryLocation.trim(),
        deliveryNotes: editDeliveryNotes.trim(),
      });

      if (!res.ok || !res.sale) {
        setEditError(res.message || 'No se pudo guardar los cambios.');
        return;
      }

      const updatedSale = res.sale;
      setSales((prev) =>
        prev.map((s) =>
          s.orderId === editingSale.orderId
            ? { ...updatedSale, timestamp: updatedSale.timestamp || s.timestamp }
            : s
        )
      );
      setEditingSale(null);
    } catch (err) {
      setEditError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar los cambios.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const editStatusOptions = useMemo(() => {
    const opts = [...PAYMENT_STATUS_OPTIONS];
    if (editPaymentStatus && !opts.includes(editPaymentStatus)) {
      opts.push(editPaymentStatus);
    }
    return opts;
  }, [editPaymentStatus]);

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
        <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#071A2F]/10 bg-white px-4 py-3 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#071A2F]/55">
              Total ventas
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-[#071A2F]">
              {stats.totalCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#2D6A4A]/20 bg-white px-4 py-3 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2D6A4A]">
              Entregados
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-[#2D6A4A]">
              {stats.deliveredCount}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-white px-4 py-3 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
              Pendientes
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-amber-700">
              {stats.pendingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#071A2F]/10 bg-white px-4 py-3 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#071A2F]/55">
              Monto visible
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-[#071A2F]">
              {formatLempiras(stats.filteredTotal)}
            </p>
          </div>
        </div>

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

            <select
              value={deliveryFilter}
              onChange={(e) =>
                setDeliveryFilter(e.target.value as DeliveryFilter)
              }
              className="rounded-full border border-[#071A2F]/15 bg-[#ECEAD9]/60 px-3 py-2 text-xs font-semibold text-[#071A2F] cursor-pointer"
            >
              <option value="todos">Entrega: Todos</option>
              <option value="pendientes">Pendientes de entrega</option>
              <option value="entregados">Entregados</option>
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
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="rounded-full bg-[#ECEAD9] px-2.5 py-0.5 text-[11px] font-semibold text-[#071A2F]">
                          {sale.paymentStatus}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            sale.delivered
                              ? 'bg-[#2D6A4A]/15 text-[#2D6A4A]'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {sale.delivered ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Entregado
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3" />
                              Pendiente de entrega
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 rounded-lg bg-[#ECEAD9]/60 px-2.5 py-1.5 text-[11px] text-[#071A2F]/80">
                      {sale.bacAccountUsed}
                    </p>

                    {sale.deliveryLocation || sale.deliveryNotes ? (
                      <button
                        type="button"
                        onClick={() => openEditModal(sale)}
                        className="mt-2 flex w-full items-start gap-2 rounded-lg border border-[#2D6A4A]/20 bg-[#2D6A4A]/5 px-2.5 py-2 text-left transition hover:bg-[#2D6A4A]/10 cursor-pointer"
                      >
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2D6A4A]" />
                        <div className="min-w-0 flex-1 text-[11px]">
                          {sale.deliveryLocation && (
                            <p className="font-bold text-[#071A2F]">
                              {sale.deliveryLocation}
                            </p>
                          )}
                          {sale.deliveryNotes && (
                            <p className="text-[#071A2F]/75">
                              {sale.deliveryNotes}
                            </p>
                          )}
                        </div>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEditModal(sale)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#2D6A4A]/35 px-2.5 py-1.5 text-[11px] font-semibold text-[#2D6A4A] transition hover:bg-[#2D6A4A]/5 cursor-pointer"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        + Agregar lugar / info de entrega
                      </button>
                    )}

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
                      onClick={() => setViewingSaleId(sale.orderId)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#071A2F] px-3 py-2 text-xs font-bold text-[#FFF3A9] hover:bg-[#071A2F]/90 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Ver ticket
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleDelivered(sale)}
                      disabled={togglingIds.has(sale.orderId)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-60 ${
                        sale.delivered
                          ? 'bg-[#2D6A4A] text-white hover:bg-[#2D6A4A]/90'
                          : 'border border-amber-500/40 bg-amber-100 text-amber-900 hover:bg-amber-200'
                      }`}
                    >
                      {togglingIds.has(sale.orderId) ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : sale.delivered ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {sale.delivered ? 'Entregado' : 'Marcar entregado'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(sale)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#071A2F]/20 bg-white px-3 py-2 text-xs font-bold text-[#071A2F] hover:bg-[#ECEAD9] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>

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

      {/* Modal de ticket completo con fotos de artículos */}
      {viewingSale && (() => {
        const badge = getPaymentBadge(viewingSale);
        const resolvedItems = resolveSaleItems(viewingSale, productsById);

        return (
          <div
            className="no-print fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setViewingSaleId(null)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#071A2F]/15 bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-dashed border-[#071A2F]/20 bg-[#ECEAD9]/60 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#071A2F] sm:text-xl">
                      Ticket {viewingSale.orderId}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-white ${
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
                  <p className="mt-0.5 text-xs text-[#071A2F]/65">
                    {viewingSale.timestamp}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingSaleId(null)}
                  className="rounded-full p-1.5 text-[#071A2F]/60 hover:bg-[#071A2F]/10 hover:text-[#071A2F] cursor-pointer"
                  aria-label="Cerrar ticket"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Contenido */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
                {/* Cliente y estado de pago */}
                <div className="rounded-2xl border border-[#071A2F]/10 bg-[#ECEAD9]/35 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#071A2F]/55">
                        Cliente
                      </p>
                      <p className="text-base font-extrabold text-[#071A2F]">
                        {viewingSale.customerName}
                      </p>
                      <p className="text-xs font-medium text-[#071A2F]/75">
                        Tel / WhatsApp: {viewingSale.customerPhone}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#071A2F] shadow-2xs">
                        {viewingSale.paymentStatus}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          viewingSale.delivered
                            ? 'bg-[#2D6A4A]/15 text-[#2D6A4A]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {viewingSale.delivered ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Entregado
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" />
                            Pendiente de entrega
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs text-[#071A2F]/80">
                    <span>{viewingSale.bacAccountUsed}</span>
                    {viewingSale.receiptUrl.startsWith('http') && (
                      <a
                        href={viewingSale.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#2D6A4A] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Ver comprobante
                      </a>
                    )}
                  </div>
                </div>

                {/* Información de entrega */}
                {viewingSale.deliveryLocation || viewingSale.deliveryNotes ? (
                  <button
                    type="button"
                    onClick={() => openEditModal(viewingSale)}
                    className="flex w-full items-start gap-2.5 rounded-2xl border border-[#2D6A4A]/25 bg-[#2D6A4A]/5 p-3.5 text-left transition hover:bg-[#2D6A4A]/10 cursor-pointer"
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4A]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#2D6A4A]">
                        Información de entrega
                      </p>
                      {viewingSale.deliveryLocation && (
                        <p className="mt-0.5 text-sm font-bold text-[#071A2F]">
                          {viewingSale.deliveryLocation}
                        </p>
                      )}
                      {viewingSale.deliveryNotes && (
                        <p className="mt-0.5 text-xs text-[#071A2F]/75">
                          {viewingSale.deliveryNotes}
                        </p>
                      )}
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openEditModal(viewingSale)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#2D6A4A]/35 px-3 py-2.5 text-xs font-semibold text-[#2D6A4A] transition hover:bg-[#2D6A4A]/5 cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    + Agregar lugar / info de entrega
                  </button>
                )}

                {/* Artículos con imagen */}
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#071A2F]/60">
                    <Package className="h-4 w-4" />
                    <span>Artículos ({resolvedItems.length})</span>
                  </div>

                  {resolvedItems.length === 0 ? (
                    <p className="rounded-2xl border border-[#071A2F]/10 bg-[#ECEAD9]/30 p-4 text-center text-xs text-[#071A2F]/60">
                      No hay artículos registrados en este ticket.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {resolvedItems.map((item) => {
                        const mainPhoto = item.product?.photos[0] || '';
                        const extraPhotos =
                          item.product && item.product.photos.length > 1
                            ? item.product.photos.slice(1)
                            : [];

                        return (
                          <div
                            key={item.key}
                            className="flex items-start gap-3 rounded-2xl border border-[#071A2F]/10 bg-[#ECEAD9]/30 p-3"
                          >
                            {mainPhoto ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewPhoto({
                                    url: mainPhoto,
                                    title: item.summary,
                                  })
                                }
                                className="shrink-0 overflow-hidden rounded-xl ring-1 ring-[#071A2F]/10 transition hover:scale-[1.03] cursor-pointer"
                                title="Ver foto en grande"
                              >
                                <SmartImage
                                  src={mainPhoto}
                                  alt={item.summary}
                                  className="h-20 w-20 object-cover"
                                />
                              </button>
                            ) : (
                              <SmartImage
                                src=""
                                alt={item.summary}
                                className="h-20 w-20 shrink-0 rounded-xl"
                              />
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-[#071A2F]">
                                {item.summary}
                              </p>

                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {item.id && (
                                  <span className="rounded-full bg-[#071A2F]/10 px-2 py-0.5 text-[10px] font-bold text-[#071A2F]">
                                    {item.id}
                                  </span>
                                )}
                                {item.product?.category && (
                                  <span className="rounded-full bg-[#2D6A4A]/15 px-2 py-0.5 text-[10px] font-semibold text-[#2D6A4A]">
                                    {item.product.category}
                                  </span>
                                )}
                              </div>

                              {item.product?.description && (
                                <p className="mt-1 line-clamp-2 text-xs text-[#071A2F]/70">
                                  {item.product.description}
                                </p>
                              )}

                              {extraPhotos.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {extraPhotos.map((photoUrl, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() =>
                                        setPreviewPhoto({
                                          url: photoUrl,
                                          title: `${item.summary} (${idx + 2})`,
                                        })
                                      }
                                      className="overflow-hidden rounded-md ring-1 ring-[#071A2F]/15 transition hover:scale-105 cursor-pointer"
                                      title={`Ver foto ${idx + 2}`}
                                    >
                                      <SmartImage
                                        src={photoUrl}
                                        alt={`${item.summary} foto ${idx + 2}`}
                                        className="h-8 w-8 object-cover"
                                      />
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Total */}
                <div className="flex items-center justify-between border-t-2 border-[#071A2F]/15 pt-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#071A2F]/60">
                    Total
                  </span>
                  <span
                    className={`text-2xl font-extrabold ${
                      badge.isCash ? 'text-[#D90D0D]' : 'text-[#071A2F]'
                    }`}
                  >
                    {formatLempiras(viewingSale.total)}
                  </span>
                </div>
              </div>

              {/* Footer acciones */}
              <div className="flex flex-wrap items-center gap-2 border-t border-[#071A2F]/10 bg-[#ECEAD9]/40 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => handleToggleDelivered(viewingSale)}
                  disabled={togglingIds.has(viewingSale.orderId)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-60 ${
                    viewingSale.delivered
                      ? 'bg-[#2D6A4A] text-white hover:bg-[#2D6A4A]/90'
                      : 'border border-amber-500/40 bg-amber-100 text-amber-900 hover:bg-amber-200'
                  }`}
                >
                  {togglingIds.has(viewingSale.orderId) ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : viewingSale.delivered ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  {viewingSale.delivered ? 'Entregado' : 'Marcar entregado'}
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(viewingSale)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#071A2F]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#071A2F] hover:bg-[#ECEAD9] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>

                <button
                  type="button"
                  onClick={() => downloadTicketPng(viewingSale)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2D6A4A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#2D6A4A]/90 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar PNG
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintSingle(viewingSale.orderId)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#071A2F] px-3.5 py-2 text-xs font-bold text-[#FFF3A9] hover:bg-[#071A2F]/90 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimir
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Lightbox de foto de artículo */}
      {previewPhoto && (
        <div
          className="no-print fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setPreviewPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewPhoto(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 cursor-pointer"
            aria-label="Cerrar foto"
          >
            <X className="h-6 w-6" />
          </button>
          <div
            className="flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <SmartImage
              src={previewPhoto.url}
              alt={previewPhoto.title}
              className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain"
            />
            <p className="max-w-lg text-center text-sm font-semibold text-white">
              {previewPhoto.title}
            </p>
          </div>
        </div>
      )}

      {/* Modal para editar ticket / venta */}
      {editingSale && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={closeEditModal}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#071A2F]/15 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#071A2F]/10 bg-[#ECEAD9]/60 px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#071A2F]">
                  Editar venta {editingSale.orderId}
                </h2>
                <p className="text-xs text-[#071A2F]/65">
                  {editingSale.timestamp}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                className="rounded-full p-1.5 text-[#071A2F]/60 hover:bg-[#071A2F]/10 hover:text-[#071A2F] cursor-pointer disabled:opacity-50"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                    Cliente *
                  </label>
                  <input
                    type="text"
                    required
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={editCustomerPhone}
                    onChange={(e) => setEditCustomerPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                  Método / Cuenta de pago
                </label>
                <input
                  type="text"
                  value={editBacAccount}
                  onChange={(e) => setEditBacAccount(e.target.value)}
                  className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {BAC_ACCOUNTS.map((acc) => {
                    const label = `${acc.accountNumber} - ${acc.holderName}`;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setEditBacAccount(label)}
                        className="rounded-full border border-[#071A2F]/15 bg-[#ECEAD9]/60 px-2.5 py-1 text-[11px] font-semibold text-[#071A2F] hover:bg-[#ECEAD9] cursor-pointer"
                      >
                        {acc.holderName.split(' ')[0]} ({acc.accountNumber})
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setEditBacAccount('Efectivo al entregar')}
                    className="rounded-full border border-[#D90D0D]/25 bg-[#D90D0D]/10 px-2.5 py-1 text-[11px] font-semibold text-[#D90D0D] hover:bg-[#D90D0D]/20 cursor-pointer"
                  >
                    Efectivo al entregar
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                  Estado de pago
                </label>
                <select
                  value={editPaymentStatus}
                  onChange={(e) => setEditPaymentStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none cursor-pointer"
                >
                  {editStatusOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3 rounded-2xl border border-[#2D6A4A]/20 bg-[#2D6A4A]/5 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#2D6A4A]">
                  <MapPin className="h-4 w-4" />
                  <span>Información de entrega</span>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                    ¿Ya se entregó?
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditDelivered((prev) => !prev)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition cursor-pointer ${
                      editDelivered
                        ? 'border-[#2D6A4A] bg-[#2D6A4A] text-white'
                        : 'border-amber-500/40 bg-amber-100 text-amber-900'
                    }`}
                  >
                    {editDelivered ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Sí, entregado
                      </>
                    ) : (
                      <>
                        <Clock className="h-4 w-4" />
                        Pendiente de entrega
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                    Lugar de entrega
                  </label>
                  <input
                    type="text"
                    value={editDeliveryLocation}
                    onChange={(e) => setEditDeliveryLocation(e.target.value)}
                    placeholder="Ej. Iglesia, Col. San Martín, domicilio..."
                    className="w-full rounded-xl border border-[#071A2F]/20 bg-white px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                    Notas de entrega
                  </label>
                  <textarea
                    rows={2}
                    value={editDeliveryNotes}
                    onChange={(e) => setEditDeliveryNotes(e.target.value)}
                    placeholder="Ej. Horario, referencia o persona que recibe..."
                    className="w-full rounded-xl border border-[#071A2F]/20 bg-white px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                  Artículos{' '}
                  <span className="font-normal text-[#071A2F]/55">
                    (un artículo por línea)
                  </span>
                </label>
                <textarea
                  rows={4}
                  value={editItemsText}
                  onChange={(e) => setEditItemsText(e.target.value)}
                  className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                    IDs de artículos
                  </label>
                  <input
                    type="text"
                    value={editItemIds}
                    onChange={(e) => setEditItemIds(e.target.value)}
                    placeholder="BN-001, BN-002"
                    className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                    Total (L)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editTotal}
                    onChange={(e) => setEditTotal(e.target.value)}
                    className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm font-bold text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#071A2F]">
                  Comprobante / Nota
                </label>
                <input
                  type="text"
                  value={editReceiptUrl}
                  onChange={(e) => setEditReceiptUrl(e.target.value)}
                  className="w-full rounded-xl border border-[#071A2F]/20 bg-[#ECEAD9]/30 px-3 py-2 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:outline-none"
                />
              </div>

              {editError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#D90D0D]/30 bg-[#D90D0D]/10 p-3 text-xs font-medium text-[#D90D0D]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-[#071A2F]/10 pt-3">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={savingEdit}
                  className="rounded-xl border border-[#071A2F]/20 bg-white px-4 py-2 text-xs font-bold text-[#071A2F] hover:bg-[#ECEAD9] cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D6A4A] px-5 py-2 text-xs font-bold text-white hover:bg-[#2D6A4A]/90 cursor-pointer disabled:opacity-60"
                >
                  {savingEdit ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Guardar cambios
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                <p className="text-[10px]">
                  Estado: {sale.paymentStatus}
                  {sale.delivered ? ' · ENTREGADO' : ''}
                </p>
              </div>

              <div className="text-xs">
                <p className="font-bold">{sale.customerName}</p>
                <p>Tel: {sale.customerPhone}</p>
                <p className="mt-0.5 text-[10px] text-gray-700">
                  {sale.bacAccountUsed}
                </p>
                {sale.deliveryLocation && (
                  <p className="mt-0.5 text-[10px] font-semibold text-black">
                    Entrega: {sale.deliveryLocation}
                  </p>
                )}
                {sale.deliveryNotes && (
                  <p className="mt-0.5 text-[10px] text-gray-700">
                    Nota entrega: {sale.deliveryNotes}
                  </p>
                )}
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
