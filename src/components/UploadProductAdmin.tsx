import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  Star,
  Ticket,
  Trash2,
  Upload,
} from 'lucide-react';
import { fetchSales, uploadNewProduct } from '../services/api';
import { PhotoUploadItem } from '../types';
import { formatLempiras, getOriginalPrice } from '../utils/format';
import { compressReceiptImage } from '../utils/image';

const PIN_SESSION_KEY = 'bazar_admin_pin';
const QUICK_CATEGORIES = [
  'Ropa',
  'Zapatos',
  'Accesorios',
  'Cocina',
  'Hogar',
  'Tecnología',
  'Decoración',
  'Útiles',
];

interface SelectedPhoto extends PhotoUploadItem {
  preview: string;
}

interface UploadProductAdminProps {
  onBackToStore: () => void;
  onGoToTickets: () => void;
}

export function UploadProductAdmin({
  onBackToStore,
  onGoToTickets,
}: UploadProductAdminProps) {
  const [pin, setPin] = useState(
    () => sessionStorage.getItem(PIN_SESSION_KEY) || ''
  );
  const [pinInput, setPinInput] = useState('');
  const [authenticated, setAuthenticated] = useState(Boolean(pin));
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Ropa');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [processingPhotos, setProcessingPhotos] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<{
    id: string;
    name: string;
    photosCount: number;
  } | null>(null);

  useEffect(() => {
    if (pin) {
      setAuthenticated(true);
    }
  }, [pin]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      await fetchSales(cleaned);
      sessionStorage.setItem(PIN_SESSION_KEY, cleaned);
      setPin(cleaned);
      setAuthenticated(true);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'PIN incorrecto o error de red.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePhotoFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setErrorMsg(null);
    setProcessingPhotos(true);
    try {
      const files = Array.from(fileList);
      const processed: SelectedPhoto[] = [];
      for (const file of files) {
        const compressed = await compressReceiptImage(file, 1200, 0.8);
        processed.push({
          ...compressed,
          preview: `data:${compressed.mimeType};base64,${compressed.base64}`,
        });
      }
      setPhotos((prev) => [...prev, ...processed]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudieron procesar las fotos.'
      );
    } finally {
      setProcessingPhotos(false);
      e.target.value = '';
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const makeCover = (index: number) => {
    setPhotos((prev) => {
      if (index === 0 || index >= prev.length) return prev;
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      next.unshift(chosen);
      return next;
    });
  };

  const handleReset = () => {
    setName('');
    setPrice('');
    setDescription('');
    setPhotos([]);
    setErrorMsg(null);
    setCreatedInfo(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedPrice = Number(price);
    if (!name.trim()) {
      setErrorMsg('Ingresa el nombre del artículo.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg('Ingresa un precio válido mayor a 0.');
      return;
    }
    if (!category.trim()) {
      setErrorMsg('Elige o escribe una categoría.');
      return;
    }
    if (photos.length === 0) {
      setErrorMsg('Sube al menos 1 foto del artículo.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await uploadNewProduct({
        pin,
        name: name.trim(),
        price: parsedPrice,
        category: category.trim(),
        description: description.trim(),
        photos: photos.map(({ base64, mimeType, fileName }) => ({
          base64,
          mimeType,
          fileName,
        })),
      });

      if (!response.ok) {
        if (response.error === 'UNAUTHORIZED') {
          sessionStorage.removeItem(PIN_SESSION_KEY);
          setAuthenticated(false);
          setPin('');
          setAuthError('PIN incorrecto. Vuelve a ingresarlo.');
          return;
        }
        setErrorMsg(
          response.message ||
            'No se pudo guardar el artículo. Revisa que hayas actualizado Code.gs en Apps Script.'
        );
        return;
      }

      setCreatedInfo({
        id: response.id || 'BN-OK',
        name: name.trim(),
        photosCount: response.photosCount || photos.length,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error de conexión al subir el artículo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const numericPrice = Number(price);
  const showPricePreview = Number.isFinite(numericPrice) && numericPrice > 0;

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#2D6A4A] p-4">
        <div className="w-full max-w-sm rounded-3xl border border-[#FFF3A9]/35 bg-[#ECEAD9] p-7 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#071A2F] text-[#FFF3A9]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold text-[#071A2F]">
            Subir Artículos
          </h1>
          <p className="mt-1.5 text-sm text-[#071A2F]/75">
            Ingresa el PIN de administrador para agregar productos al catálogo.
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
            {authError && (
              <div className="flex items-start gap-2 rounded-xl border border-[#D90D0D]/30 bg-[#D90D0D]/10 p-3 text-left text-xs font-medium text-[#D90D0D]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2D6A4A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#2D6A4A]/90 disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? (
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
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#071A2F]/10 bg-[#2D6A4A] text-white shadow-sm">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
                Subir Artículo
              </h1>
              <p className="text-[11px] text-[#ECEAD9]/80">
                Se guarda en Drive y en Google Sheets
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToTickets}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3A9] px-3.5 py-1.5 text-xs font-bold text-[#071A2F] hover:bg-white cursor-pointer"
          >
            <Ticket className="h-3.5 w-3.5" />
            Tickets
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        {createdInfo ? (
          <div className="rounded-3xl border border-[#2D6A4A]/25 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#2D6A4A]/15 text-[#2D6A4A]">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="font-display mt-4 text-2xl font-bold text-[#071A2F]">
              ¡Artículo publicado!
            </h2>
            <p className="mt-2 text-sm text-[#071A2F]/75">
              <strong>{createdInfo.name}</strong> se guardó con{' '}
              {createdInfo.photosCount}{' '}
              {createdInfo.photosCount === 1 ? 'foto' : 'fotos'} en tu Google
              Drive y ya aparece disponible en el catálogo.
            </p>
            <div className="mx-auto mt-4 inline-block rounded-2xl bg-[#ECEAD9] px-5 py-2.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#071A2F]/60">
                ID asignado automáticamente
              </span>
              <span className="text-xl font-extrabold text-[#2D6A4A]">
                {createdInfo.id}
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-2xl bg-[#2D6A4A] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#2D6A4A]/90 cursor-pointer"
              >
                Subir otro artículo
              </button>
              <button
                type="button"
                onClick={onBackToStore}
                className="rounded-2xl border border-[#071A2F]/15 bg-[#ECEAD9] px-6 py-3.5 text-sm font-bold text-[#071A2F] hover:bg-[#071A2F]/10 cursor-pointer"
              >
                Ver en la tienda
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-[#071A2F]/10 bg-white p-5 shadow-sm sm:p-7"
          >
            {/* Nombre */}
            <div>
              <label
                htmlFor="prodName"
                className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70"
              >
                Nombre del artículo
              </label>
              <input
                id="prodName"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Blusa azul manga larga Talla M"
                className="mt-1.5 w-full rounded-xl border border-[#071A2F]/15 bg-[#ECEAD9]/40 px-4 py-3 text-sm text-[#071A2F] placeholder:text-[#071A2F]/40 focus:border-[#2D6A4A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4A]/20"
              />
            </div>

            {/* Precio + vista previa de rebaja */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prodPrice"
                  className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70"
                >
                  Precio de venta (L)
                </label>
                <input
                  id="prodPrice"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="any"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Ej. 100"
                  className="mt-1.5 w-full rounded-xl border border-[#071A2F]/15 bg-[#ECEAD9]/40 px-4 py-3 text-sm font-bold text-[#071A2F] placeholder:text-[#071A2F]/40 focus:border-[#2D6A4A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4A]/20"
                />
              </div>

              <div className="flex flex-col justify-end">
                <div className="rounded-xl border border-[#071A2F]/10 bg-[#ECEAD9]/50 px-4 py-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#071A2F]/55">
                    Así se verá en la tienda
                  </span>
                  {showPricePreview ? (
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="text-lg font-extrabold text-[#D90D0D]">
                        {formatLempiras(numericPrice)}
                      </span>
                      <span className="text-xs font-medium text-[#071A2F]/45 line-through">
                        {formatLempiras(getOriginalPrice(numericPrice))}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-[#071A2F]/45">
                      Escribe un precio...
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Categoría */}
            <div>
              <label
                htmlFor="prodCategory"
                className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70"
              >
                Categoría
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-[#2D6A4A] text-white'
                          : 'border border-[#071A2F]/15 bg-[#ECEAD9]/50 text-[#071A2F] hover:border-[#2D6A4A]/50'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <input
                id="prodCategory"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="O escribe otra categoría..."
                className="mt-2.5 w-full rounded-xl border border-[#071A2F]/15 bg-[#ECEAD9]/40 px-4 py-2.5 text-sm text-[#071A2F] focus:border-[#2D6A4A] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Descripción */}
            <div>
              <label
                htmlFor="prodDescription"
                className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70"
              >
                Descripción
              </label>
              <textarea
                id="prodDescription"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Talla, estado, color, marca, detalles..."
                className="mt-1.5 w-full rounded-xl border border-[#071A2F]/15 bg-[#ECEAD9]/40 px-4 py-3 text-sm text-[#071A2F] placeholder:text-[#071A2F]/40 focus:border-[#2D6A4A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4A]/20"
              />
            </div>

            {/* Fotos (1 o múltiples) */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#071A2F]/70">
                  Fotos del artículo ({photos.length})
                </label>
                {photos.length > 1 && (
                  <span className="text-[11px] text-[#071A2F]/55">
                    La foto #1 es la portada
                  </span>
                )}
              </div>

              <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#071A2F]/20 bg-[#ECEAD9]/35 px-4 py-6 text-center transition hover:border-[#2D6A4A] hover:bg-[#2D6A4A]/5">
                {processingPhotos ? (
                  <Loader2 className="h-8 w-8 animate-spin text-[#2D6A4A]" />
                ) : (
                  <ImagePlus className="h-8 w-8 text-[#2D6A4A]" />
                )}
                <span className="mt-2 text-sm font-semibold text-[#071A2F]">
                  {processingPhotos
                    ? 'Comprimiendo fotos...'
                    : 'Toca aquí para elegir una o varias fotos'}
                </span>
                <span className="mt-0.5 text-xs text-[#071A2F]/55">
                  Se guardarán en tu carpeta oficial de Google Drive
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoFiles}
                  className="hidden"
                />
              </label>

              {photos.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {photos.map((photo, idx) => (
                    <div
                      key={`${photo.fileName}-${idx}`}
                      className={`group relative aspect-[3/4] overflow-hidden rounded-xl border-2 bg-[#ECEAD9] ${
                        idx === 0 ? 'border-[#2D6A4A]' : 'border-[#071A2F]/15'
                      }`}
                    >
                      <img
                        src={photo.preview}
                        alt={`Foto ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />

                      {idx === 0 ? (
                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[#2D6A4A] px-2 py-0.5 text-[10px] font-bold text-white">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          Portada
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makeCover(idx)}
                          title="Usar como portada"
                          className="absolute left-1.5 top-1.5 rounded-full bg-[#071A2F]/80 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#2D6A4A] cursor-pointer"
                        >
                          Portada
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        aria-label="Quitar foto"
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#D90D0D] text-white shadow-sm hover:bg-[#D90D0D]/90 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#D90D0D]/30 bg-[#D90D0D]/10 p-3.5 text-xs font-medium text-[#D90D0D]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || processingPhotos}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2D6A4A] px-6 py-4 text-base font-bold text-white shadow-sm transition hover:bg-[#2D6A4A]/90 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Subiendo fotos y guardando...
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5" />
                  Publicar artículo
                </>
              )}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
