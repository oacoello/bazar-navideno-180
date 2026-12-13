import { ChangeEvent, FormEvent, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  MessageCircle,
  Upload,
  X,
} from 'lucide-react';
import { BAC_ACCOUNTS, WHATSAPP_CONTACTS } from '../config';
import { submitOrder } from '../services/api';
import { Product } from '../types';
import { formatLempiras } from '../utils/format';
import { compressReceiptImage } from '../utils/image';

interface CheckoutModalProps {
  isOpen: boolean;
  items: Product[];
  onClose: () => void;
  onSuccess: (purchasedIds: string[]) => void;
  onItemsUnavailable: (unavailableIds: string[]) => void;
}

export function CheckoutModal({
  isOpen,
  items,
  onClose,
  onSuccess,
  onItemsUnavailable,
}: CheckoutModalProps) {
  const [selectedAccountId, setSelectedAccountId] = useState(
    BAC_ACCOUNTS[0]?.id || ''
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [receiptData, setReceiptData] = useState<{
    base64: string;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const [processingImage, setProcessingImage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  if (!isOpen) return null;

  const total = items.reduce((sum, item) => sum + item.price, 0);
  const selectedAccount =
    BAC_ACCOUNTS.find((a) => a.id === selectedAccountId) || BAC_ACCOUNTS[0];

  const handleCopyAccount = async (accountNumber: string, id: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Silencioso si el navegador bloquea clipboard
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setProcessingImage(true);
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptData(compressed);
      setReceiptPreview(
        `data:${compressed.mimeType};base64,${compressed.base64}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos procesar la captura. Intenta con otra imagen.'
      );
    } finally {
      setProcessingImage(false);
    }
  };

  const handleResetAndClose = () => {
    setOrderId(null);
    setErrorMsg(null);
    setCustomerName('');
    setCustomerPhone('');
    setReceiptPreview(null);
    setReceiptData(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerName.trim()) {
      setErrorMsg('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!customerPhone.trim()) {
      setErrorMsg('Por favor ingresa tu teléfono o WhatsApp.');
      return;
    }
    if (!receiptData) {
      setErrorMsg('Por favor sube la captura de pantalla de tu comprobante BAC.');
      return;
    }

    setSubmitting(true);
    try {
      const itemsSummary = items
        .map((i) => `${i.name} (${formatLempiras(i.price)})`)
        .join(' | ');

      const response = await submitOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        bacAccountUsed: `${selectedAccount.accountNumber} - ${selectedAccount.holderName}`,
        itemIds: items.map((i) => i.id),
        itemsSummary,
        total,
        receiptBase64: receiptData.base64,
        receiptMimeType: receiptData.mimeType,
        receiptFileName: receiptData.fileName,
      });

      if (!response.ok) {
        if (
          response.error === 'ITEMS_UNAVAILABLE' &&
          response.unavailableIds?.length
        ) {
          onItemsUnavailable(response.unavailableIds);
          setErrorMsg(
            response.message ||
              'Uno o más artículos de tu carrito acaban de ser comprados por otra persona y se quitaron de tu carrito.'
          );
          return;
        }
        setErrorMsg(
          response.message ||
            'Ocurrió un error al registrar tu pedido. Intenta de nuevo.'
        );
        return;
      }

      setOrderId(response.orderId || 'CONFIRMADO');
      onSuccess(items.map((i) => i.id));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error de conexión al enviar el comprobante.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071A2F]/65 p-4 backdrop-blur-xs"
      onClick={orderId ? handleResetAndClose : onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-[#ECEAD9] p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={orderId ? handleResetAndClose : onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071A2F] shadow-xs hover:bg-[#071A2F]/5 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {orderId ? (
          /* Pantalla de éxito */
          <div className="py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#2D6A4A]/15 text-[#2D6A4A]">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="font-display mt-4 text-2xl font-bold text-[#071A2F]">
              ¡Comprobante recibido!
            </h2>
            <p className="mt-2 text-sm text-[#071A2F]/75">
              Tus piezas únicas ya quedaron reservadas. Te contactaremos por
              WhatsApp o llamada para coordinar la entrega.
            </p>

            <div className="mx-auto mt-5 max-w-xs rounded-2xl border border-[#071A2F]/10 bg-white px-4 py-3">
              <span className="block text-xs uppercase tracking-wider text-[#071A2F]/55">
                Código de pedido
              </span>
              <span className="mt-0.5 block text-lg font-bold text-[#071A2F]">
                {orderId}
              </span>
            </div>

            <div className="mt-6 rounded-2xl border border-[#071A2F]/10 bg-white p-4">
              <p className="text-xs font-semibold text-[#071A2F]/80">
                Si tienes dudas o consultas, puedes escribirnos
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {WHATSAPP_CONTACTS.map((contact) => {
                  const message = encodeURIComponent(
                    `Hola ${contact.name}, tengo una consulta sobre mi pedido ${orderId} del Bazar Navideño.`
                  );
                  return (
                    <a
                      key={contact.waNumber}
                      href={`https://wa.me/${contact.waNumber}?text=${message}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#2D6A4A] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#2D6A4A]/90"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span className="text-left leading-tight">
                        <span className="block">{contact.name}</span>
                        <span className="font-medium text-[#ECEAD9]/90">
                          {contact.displayPhone}
                        </span>
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
              className="mt-6 w-full rounded-2xl bg-[#2D6A4A] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#2D6A4A]/90 cursor-pointer"
            >
              Volver al catálogo
            </button>
          </div>
        ) : (
          /* Formulario de transferencia y comprobante */
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <span className="inline-block rounded-full bg-[#6D9F7E]/25 px-3 py-0.5 text-xs font-semibold text-[#071A2F]">
                Finalizar compra
              </span>
              <h2 className="font-display mt-2 text-2xl font-bold text-[#071A2F]">
                Transferencia BAC y Comprobante
              </h2>
            </div>

            {/* Resumen del total */}
            <div className="flex items-center justify-between rounded-2xl bg-[#071A2F] px-5 py-4 text-[#ECEAD9]">
              <div>
                <p className="text-xs text-[#ECEAD9]/75">
                  {items.length}{' '}
                  {items.length === 1 ? 'pieza seleccionada' : 'piezas seleccionadas'}
                </p>
                <p className="text-sm font-medium text-[#76AFDD]">
                  Total a transferir
                </p>
              </div>
              <p className="text-2xl font-bold text-white">
                {formatLempiras(total)}
              </p>
            </div>

            {/* Selección de cuenta BAC */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70">
                1. Elige la cuenta BAC a la que transferiste
              </label>
              <div className="mt-2 space-y-2.5">
                {BAC_ACCOUNTS.map((acc) => {
                  const isSelected = acc.id === selectedAccountId;
                  const isCopied = copiedId === acc.id;

                  return (
                    <div
                      key={acc.id}
                      onClick={() => setSelectedAccountId(acc.id)}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 bg-white p-3.5 transition cursor-pointer ${
                        isSelected
                          ? 'border-[#2D6A4A] ring-2 ring-[#2D6A4A]/15'
                          : 'border-[#071A2F]/10 hover:border-[#071A2F]/25'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-[#2D6A4A] bg-[#2D6A4A]'
                              : 'border-[#071A2F]/30'
                          }`}
                        >
                          {isSelected && (
                            <div className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#2D6A4A]">
                            {acc.bank} · {acc.currency}
                          </p>
                          <p className="text-base font-bold tracking-wide text-[#071A2F]">
                            {acc.accountNumber}
                          </p>
                          <p className="truncate text-xs text-[#071A2F]/75">
                            {acc.holderName}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyAccount(acc.accountNumber, acc.id);
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#071A2F]/15 bg-[#ECEAD9] px-3 py-1.5 text-xs font-semibold text-[#071A2F] hover:bg-[#6D9F7E]/25 cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#2D6A4A]" />
                            Copiada
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Datos del comprador */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customerName"
                  className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70"
                >
                  2. Tu nombre
                </label>
                <input
                  id="customerName"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej. María López"
                  className="mt-1.5 w-full rounded-xl border border-[#071A2F]/15 bg-white px-3.5 py-2.5 text-sm text-[#071A2F] placeholder:text-[#071A2F]/40 focus:border-[#2D6A4A] focus:outline-none focus:ring-2 focus:ring-[#2D6A4A]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="customerPhone"
                  className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70"
                >
                  3. Teléfono / WhatsApp
                </label>
                <input
                  id="customerPhone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ej. 9988-7766"
                  className="mt-1.5 w-full rounded-xl border border-[#071A2F]/15 bg-white px-3.5 py-2.5 text-sm text-[#071A2F] placeholder:text-[#071A2F]/40 focus:border-[#2D6A4A] focus:outline-none focus:ring-2 focus:ring-[#2D6A4A]/20"
                />
              </div>
            </div>

            {/* Subida de captura */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70">
                4. Captura del comprobante
              </label>

              {!receiptPreview ? (
                <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#071A2F]/20 bg-white px-4 py-7 text-center transition hover:border-[#2D6A4A] hover:bg-[#2D6A4A]/5">
                  {processingImage ? (
                    <Loader2 className="h-8 w-8 animate-spin text-[#2D6A4A]" />
                  ) : (
                    <ImagePlus className="h-8 w-8 text-[#2D6A4A]" />
                  )}
                  <span className="mt-2 text-sm font-semibold text-[#071A2F]">
                    {processingImage
                      ? 'Procesando captura...'
                      : 'Toca aquí para subir tu captura'}
                  </span>
                  <span className="mt-0.5 text-xs text-[#071A2F]/55">
                    PNG, JPG o captura de pantalla desde tu celular
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="mt-1.5 overflow-hidden rounded-2xl border border-[#071A2F]/15 bg-white p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={receiptPreview}
                      alt="Vista previa del comprobante"
                      className="h-20 w-20 rounded-xl object-cover border border-[#071A2F]/10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#071A2F]">
                        {receiptData?.fileName}
                      </p>
                      <p className="text-xs font-medium text-[#2D6A4A]">
                        Captura lista para enviar
                      </p>
                      <label className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#071A2F]/75 underline hover:text-[#071A2F]">
                        <Upload className="h-3.5 w-3.5" />
                        Cambiar imagen
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#D90D0D]/30 bg-[#D90D0D]/10 p-3.5 text-xs font-medium text-[#D90D0D]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || processingImage}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#D90D0D] px-6 py-4 text-base font-bold text-white shadow-sm transition hover:bg-[#D90D0D]/90 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Enviando pedido...
                </>
              ) : (
                'Confirmar y enviar comprobante'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
