import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Gift,
  Info,
  Instagram,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { CategoryBar } from './components/CategoryBar';
import { CheckoutModal } from './components/CheckoutModal';
import { DiscountWheelModal } from './components/DiscountWheelModal';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import {
  CartLockedModal,
  ShareBazaarModal,
  WelcomeOpeningModal,
} from './components/OpeningModals';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { Snowfall } from './components/Snowfall';
import { ThankYouNotice } from './components/ThankYouModal';
import { TicketsAdmin } from './components/TicketsAdmin';
import { UploadProductAdmin } from './components/UploadProductAdmin';
import {
  BAZAAR_CLOSING_TIME,
  BAZAAR_OPENING_TIME,
  WHATSAPP_CONTACTS,
} from './config';
import { fetchProducts } from './services/api';
import { Product } from './types';
import { WheelCacheState, loadWheelCache } from './utils/wheelDiscount';

const CART_STORAGE_KEY = 'bazar_navideno_cart_ids';

type SortOption = 'random' | 'recent' | 'price-asc' | 'price-desc';

function normalizeCategory(cat: string): string {
  return cat.trim().toLowerCase();
}

function getShuffleKey(product: Product, index: number): string {
  return `${product.id}::${index}`;
}

function buildShuffleOrder(items: Product[]): Record<string, number> {
  const keys = items.map((p, idx) => getShuffleKey(p, idx));
  for (let i = keys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [keys[i], keys[j]] = [keys[j], keys[i]];
  }
  const order: Record<string, number> = {};
  keys.forEach((key, idx) => {
    order[key] = idx;
  });
  return order;
}

export function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [shuffleOrder, setShuffleOrder] = useState<Record<string, number>>({});
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cartIds, setCartIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [sortBy, setSortBy] = useState<SortOption>('random');
  const [showSold, setShowSold] = useState(false);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const isPreviewClosed =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'closed';

  const [isBeforeOpening, setIsBeforeOpening] = useState(
    () => Date.now() < BAZAAR_OPENING_TIME
  );
  const [showWelcomeModal, setShowWelcomeModal] = useState(
    () => Date.now() < BAZAAR_OPENING_TIME
  );
  const [isBazaarClosed, setIsBazaarClosed] = useState(
    () => isPreviewClosed || Date.now() >= BAZAAR_CLOSING_TIME
  );
  const [showCartLockedModal, setShowCartLockedModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [wheelCache, setWheelCache] = useState<WheelCacheState | null>(() =>
    loadWheelCache()
  );
  const [showWheelModal, setShowWheelModal] = useState(false);
  const wheelAutoOpenedRef = useRef(false);

  const activeDiscountPercent = wheelCache?.played
    ? wheelCache.discountPercent
    : 0;

  const getAdminRoute = (): 'store' | 'tickets' | 'upload' => {
    const hash = window.location.hash;
    const path = window.location.pathname;
    if (hash === '#tickets' || path === '/tickets') return 'tickets';
    if (hash === '#subir' || path === '/subir') return 'upload';
    return 'store';
  };

  const [adminRoute, setAdminRoute] = useState<'store' | 'tickets' | 'upload'>(
    () => getAdminRoute()
  );

  useEffect(() => {
    const syncRoute = () => {
      setAdminRoute(getAdminRoute());
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchProducts();
      setProducts(result.products);
      setShuffleOrder(buildShuffleOrder(result.products));
      setIsDemo(result.isDemo);

      // Limpiar del carrito artículos que ya no estén disponibles
      const availableSet = new Set(
        result.products
          .filter((p) => p.status === 'Disponible')
          .map((p) => p.id)
      );
      setCartIds((prev) => prev.filter((id) => availableSet.has(id)));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar el catálogo. Intenta recargar.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartIds));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }, [cartIds]);

  useEffect(() => {
    if (!isBeforeOpening) return;
    const timer = setInterval(() => {
      if (Date.now() >= BAZAAR_OPENING_TIME) {
        setIsBeforeOpening(false);
        setShowWelcomeModal(false);
        setShowCartLockedModal(false);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isBeforeOpening]);

  useEffect(() => {
    if (isBazaarClosed) return;
    const timer = setInterval(() => {
      if (Date.now() >= BAZAAR_CLOSING_TIME) {
        setIsBazaarClosed(true);
        setActiveProduct(null);
        setIsCartOpen(false);
        setIsCheckoutOpen(false);
        setShowWheelModal(false);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isBazaarClosed]);

  useEffect(() => {
    if (
      wheelAutoOpenedRef.current ||
      adminRoute !== 'store' ||
      isBeforeOpening ||
      isBazaarClosed ||
      wheelCache?.played
    ) {
      return;
    }

    wheelAutoOpenedRef.current = true;
    const timer = window.setTimeout(() => {
      setShowWheelModal(true);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [adminRoute, isBeforeOpening, isBazaarClosed, wheelCache]);

  useEffect(() => {
    const hasOverlay = Boolean(
      activeProduct ||
        isCartOpen ||
        isCheckoutOpen ||
        showWelcomeModal ||
        showCartLockedModal ||
        showShareModal ||
        showWheelModal
    );
    if (!hasOverlay) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [
    activeProduct,
    isCartOpen,
    isCheckoutOpen,
    showWelcomeModal,
    showCartLockedModal,
    showShareModal,
    showWheelModal,
  ]);

  // Manejar gesto de "swipe hacia atrás" en teléfono para cerrar modales sin salir de la página
  useEffect(() => {
    const handlePopState = () => {
      setActiveProduct(null);
      setIsCartOpen(false);
      setIsCheckoutOpen(false);
      setShowWelcomeModal(false);
      setShowCartLockedModal(false);
      setShowShareModal(false);
      setShowWheelModal(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openProductModal = useCallback((product: Product) => {
    if (!window.history.state?.overlay) {
      window.history.pushState({ overlay: 'product' }, '');
    } else {
      window.history.replaceState({ overlay: 'product' }, '');
    }
    setActiveProduct(product);
  }, []);

  const openCartDrawer = useCallback(() => {
    if (isBazaarClosed) return;
    if (isBeforeOpening) {
      if (!window.history.state?.overlay) {
        window.history.pushState({ overlay: 'cart-locked' }, '');
      } else {
        window.history.replaceState({ overlay: 'cart-locked' }, '');
      }
      setShowCartLockedModal(true);
      return;
    }

    if (!window.history.state?.overlay) {
      window.history.pushState({ overlay: 'cart' }, '');
    } else {
      window.history.replaceState({ overlay: 'cart' }, '');
    }
    setIsCartOpen(true);
  }, [isBeforeOpening, isBazaarClosed]);

  const openCheckoutFromCart = useCallback(() => {
    window.history.replaceState({ overlay: 'checkout' }, '');
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  }, []);

  const openShareModal = useCallback(() => {
    if (!window.history.state?.overlay) {
      window.history.pushState({ overlay: 'share' }, '');
    } else {
      window.history.replaceState({ overlay: 'share' }, '');
    }
    setShowShareModal(true);
  }, []);

  const closeActiveOverlay = useCallback(() => {
    if (window.history.state?.overlay) {
      window.history.back();
    } else {
      setActiveProduct(null);
      setIsCartOpen(false);
      setIsCheckoutOpen(false);
      setShowWelcomeModal(false);
      setShowCartLockedModal(false);
      setShowShareModal(false);
      setShowWheelModal(false);
    }
  }, []);

  const availableProducts = useMemo(
    () => products.filter((p) => p.status === 'Disponible'),
    [products]
  );

  const soldCount = products.length - availableProducts.length;

  const categories = useMemo(() => {
    const source = showSold ? products : availableProducts;
    const seen = new Map<string, string>();
    for (const p of source) {
      const label = p.category.trim();
      if (!label) continue;
      const key = normalizeCategory(label);
      if (!seen.has(key)) {
        seen.set(key, label);
      }
    }
    return ['Todas', ...seen.values()];
  }, [products, availableProducts, showSold]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const targetCategory = normalizeCategory(selectedCategory);

    const indexed = products
      .map((product, index) => ({
        product,
        shuffleKey: getShuffleKey(product, index),
      }))
      .filter(({ product: p }) => {
        if (!showSold && p.status !== 'Disponible') return false;
        if (
          selectedCategory !== 'Todas' &&
          normalizeCategory(p.category) !== targetCategory
        ) {
          return false;
        }
        if (q) {
          const match =
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });

    if (sortBy === 'random') {
      return [...indexed]
        .sort(
          (a, b) =>
            (shuffleOrder[a.shuffleKey] ?? 0) -
            (shuffleOrder[b.shuffleKey] ?? 0)
        )
        .map((entry) => entry.product);
    }
    if (sortBy === 'recent') {
      return [...indexed].reverse().map((entry) => entry.product);
    }
    if (sortBy === 'price-asc') {
      return [...indexed]
        .sort((a, b) => a.product.price - b.product.price)
        .map((entry) => entry.product);
    }
    if (sortBy === 'price-desc') {
      return [...indexed]
        .sort((a, b) => b.product.price - a.product.price)
        .map((entry) => entry.product);
    }
    return indexed.map((entry) => entry.product);
  }, [products, shuffleOrder, showSold, selectedCategory, searchQuery, sortBy]);

  const cartItems = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return cartIds
      .map((id) => byId.get(id))
      .filter((p): p is Product => Boolean(p && p.status === 'Disponible'));
  }, [products, cartIds]);

  const handleToggleCart = (product: Product) => {
    if (isBazaarClosed) return;
    if (product.status !== 'Disponible') return;
    setCartIds((prev) =>
      prev.includes(product.id)
        ? prev.filter((id) => id !== product.id)
        : [...prev, product.id]
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCartIds((prev) => prev.filter((id) => id !== productId));
  };

  const handleOrderSuccess = (purchasedIds: string[]) => {
    const purchasedSet = new Set(purchasedIds);
    setProducts((prev) =>
      prev.map((p) =>
        purchasedSet.has(p.id) ? { ...p, status: 'Reservado' } : p
      )
    );
    setCartIds((prev) => prev.filter((id) => !purchasedSet.has(id)));
  };

  const handleItemsUnavailable = (unavailableIds: string[]) => {
    const unavailableSet = new Set(unavailableIds);
    setProducts((prev) =>
      prev.map((p) =>
        unavailableSet.has(p.id) ? { ...p, status: 'Reservado' } : p
      )
    );
    setCartIds((prev) => prev.filter((id) => !unavailableSet.has(id)));
    loadCatalog();
  };

  const hideHeroForSearch = isSearchFocused || searchQuery.trim().length > 0;

  if (adminRoute === 'tickets') {
    return (
      <TicketsAdmin
        onBackToStore={() => {
          window.history.pushState({}, '', '/');
          setAdminRoute('store');
        }}
        onGoToUpload={() => {
          window.history.pushState({}, '', '/subir');
          setAdminRoute('upload');
        }}
      />
    );
  }

  if (adminRoute === 'upload') {
    return (
      <UploadProductAdmin
        onBackToStore={() => {
          window.history.pushState({}, '', '/');
          setAdminRoute('store');
        }}
        onGoToTickets={() => {
          window.history.pushState({}, '', '/tickets');
          setAdminRoute('tickets');
        }}
      />
    );
  }

  return (
    <div className="bg-christmas-pattern relative flex min-h-screen flex-col text-[#ECEAD9]">
      <Snowfall />

      <Header
        cartCount={cartItems.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocusChange={setIsSearchFocused}
        onOpenCart={openCartDrawer}
        onOpenShare={openShareModal}
        isClosed={isBazaarClosed}
      />

      <main
        className={`relative z-10 flex-1 ${
          isBazaarClosed ? 'flex flex-col' : 'pb-16'
        }`}
      >
        {isBazaarClosed ? (
          <ThankYouNotice />
        ) : (
          <>
            {!hideHeroForSearch && (
              <Hero
                availableCount={availableProducts.length}
                activeDiscountPercent={activeDiscountPercent}
                isClosed={isBazaarClosed}
              />
            )}

            {/* Aviso de modo demo cuando aún no se configura Google Sheets */}
            {isDemo && !loading && (
              <div className="mx-auto mt-5 max-w-6xl px-4 sm:px-6">
                <div className="flex items-start gap-3 rounded-2xl border border-[#76AFDD]/50 bg-[#071A2F]/85 px-4 py-3 text-xs text-[#ECEAD9] sm:text-sm">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#76AFDD]" />
                  <div>
                    <span className="font-semibold text-[#FFF3A9]">
                      Modo vista previa:
                    </span>{' '}
                    Estás viendo productos de ejemplo. Cuando conectes tu Google
                    Sheet en{' '}
                    <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs text-[#FFF3A9]">
                      VITE_APPS_SCRIPT_URL
                    </code>
                    , aparecerán tus 100 artículos reales y las ventas se guardarán
                    en tu hoja de cálculo.
                  </div>
                </div>
              </div>
            )}

            {/* Filtros y ordenamiento */}
            <section className="mx-auto mt-6 max-w-6xl px-4 sm:px-6">
              <CategoryBar
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                controls={
                  <>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Ordenar catálogo"
                      className="rounded-full border border-[#FFF3A9]/30 bg-[#ECEAD9] px-3.5 py-1.5 text-xs font-semibold text-[#071A2F] focus:border-[#FFF3A9] focus:outline-none cursor-pointer"
                    >
                      <option value="random">Descubrir (aleatorio)</option>
                      <option value="recent">Más recientes</option>
                      <option value="price-asc">Precio: menor a mayor</option>
                      <option value="price-desc">Precio: mayor a menor</option>
                    </select>

                    <button
                      type="button"
                      onClick={loadCatalog}
                      disabled={loading}
                      title="Actualizar disponibilidad"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF3A9]/30 bg-[#ECEAD9] px-3 py-1.5 text-xs font-semibold text-[#071A2F] hover:bg-[#FFF3A9] disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                      />
                      <span className="hidden sm:inline">Actualizar</span>
                    </button>
                  </>
                }
              />
            </section>

            {/* Grilla de productos */}
            <section className="mx-auto mt-6 max-w-6xl px-4 sm:px-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <Loader2 className="h-9 w-9 animate-spin text-[#FFF3A9]" />
                  <p className="mt-3 text-sm font-medium text-[#ECEAD9]/90">
                    Cargando piezas del bazar...
                  </p>
                </div>
              ) : error ? (
                <div className="mx-auto max-w-md rounded-3xl border border-[#D90D0D]/30 bg-[#ECEAD9] p-8 text-center shadow-md">
                  <AlertTriangle className="mx-auto h-9 w-9 text-[#D90D0D]" />
                  <p className="mt-3 font-semibold text-[#071A2F]">{error}</p>
                  <button
                    type="button"
                    onClick={loadCatalog}
                    className="mt-4 rounded-full bg-[#2D6A4A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4A]/90 cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="mx-auto max-w-md rounded-3xl border border-[#FFF3A9]/25 bg-[#ECEAD9] p-10 text-center shadow-md">
                  <ShoppingBag className="mx-auto h-10 w-10 text-[#071A2F]/35" />
                  <h3 className="mt-3 font-semibold text-[#071A2F]">
                    No encontramos artículos con ese filtro
                  </h3>
                  <p className="mt-1 text-sm text-[#071A2F]/65">
                    Prueba limpiando el buscador o seleccionando otra categoría.
                  </p>
                  {(searchQuery || selectedCategory !== 'Todas') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('Todas');
                      }}
                      className="mt-4 rounded-full bg-[#2D6A4A] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Ver todo el catálogo
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                  {filteredProducts.map((product, idx) => (
                    <ProductCard
                      key={`${selectedCategory}-${product.id}-${idx}`}
                      product={product}
                      inCart={cartIds.includes(product.id)}
                      onOpen={openProductModal}
                      onToggleCart={handleToggleCart}
                      isClosed={isBazaarClosed}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#FFF3A9]/20 bg-[#071A2F]/90 py-7 text-[#ECEAD9] backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#FFF3A9]">
              Lo recaudado es a beneficio del transporte de los jóvenes hacia el
              campamento 180.
            </p>
            <p className="text-xs text-[#ECEAD9]/70">
              Todas las piezas son únicas · Edición diciembre{' '}
              {new Date().getFullYear()}
            </p>
          </div>

          <div className="flex flex-col items-center gap-3 sm:items-end">
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-end">
              {WHATSAPP_CONTACTS.map((contact) => (
                <a
                  key={contact.waNumber}
                  href={`https://wa.me/${contact.waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#6D9F7E]/50 bg-[#2D6A4A]/40 px-3.5 py-2 text-xs font-semibold text-[#ECEAD9] transition hover:bg-[#2D6A4A] hover:text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#FFF3A9]" />
                  <span>
                    {contact.name}: {contact.displayPhone}
                  </span>
                </a>
              ))}

              <a
                href="https://instagram.com/180comayagua"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#FFF3A9]/35 bg-white/10 px-4 py-2 text-xs font-semibold text-[#FFF3A9] transition hover:bg-[#FFF3A9] hover:text-[#071A2F]"
              >
                <Instagram className="h-4 w-4" />
                <span>@180comayagua</span>
              </a>
            </div>

            {!isBazaarClosed && soldCount > 0 && (
              <button
                type="button"
                onClick={() => setShowSold((prev) => !prev)}
                className="text-xs font-medium text-[#ECEAD9]/75 underline decoration-[#ECEAD9]/35 underline-offset-4 hover:text-[#FFF3A9] cursor-pointer"
              >
                {showSold
                  ? 'Ocultar piezas ya vendidas'
                  : `Ver piezas ya vendidas (${soldCount})`}
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Modales y Drawer (ocultos cuando el bazar ha cerrado) */}
      {!isBazaarClosed && (
        <>
          <ProductModal
            product={activeProduct}
            inCart={activeProduct ? cartIds.includes(activeProduct.id) : false}
            onClose={closeActiveOverlay}
            onToggleCart={handleToggleCart}
            isClosed={isBazaarClosed}
          />

          <CartDrawer
            isOpen={isCartOpen}
            items={cartItems}
            discountPercent={activeDiscountPercent}
            onClose={closeActiveOverlay}
            onRemoveItem={handleRemoveFromCart}
            onCheckout={openCheckoutFromCart}
          />

          <CheckoutModal
            isOpen={isCheckoutOpen}
            items={cartItems}
            discountPercent={activeDiscountPercent}
            onClose={closeActiveOverlay}
            onSuccess={handleOrderSuccess}
            onItemsUnavailable={handleItemsUnavailable}
          />

          <WelcomeOpeningModal
            isOpen={showWelcomeModal}
            onClose={() => setShowWelcomeModal(false)}
          />

          <CartLockedModal
            isOpen={showCartLockedModal}
            onClose={closeActiveOverlay}
          />

          <ShareBazaarModal
            isOpen={showShareModal}
            onClose={closeActiveOverlay}
          />

          <DiscountWheelModal
            isOpen={showWheelModal}
            onClose={() => setShowWheelModal(false)}
            onPrizeLocked={(state) => setWheelCache(state)}
          />

          {!wheelCache?.played && !isBeforeOpening && !showWheelModal && (
            <button
              type="button"
              onClick={() => setShowWheelModal(true)}
              className="fixed bottom-4 left-4 z-30 inline-flex items-center gap-2 rounded-full border-2 border-[#FFF3A9] bg-[#D90D0D] px-4 py-2.5 text-xs font-extrabold text-[#FFF3A9] shadow-xl transition hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Gift className="h-4 w-4" />
              <span>Gira y gana hasta 25%</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default App;
