import { useState, useEffect } from 'react';
import { CATALOG_SERIES, CategoryId, ProductSeries } from './data/catalog';
import { HomeView } from './components/HomeView';
import { CategoryView } from './components/CategoryView';
import { SeriesDetailView } from './components/SeriesDetailView';
import { AiAssistantWidget } from './components/AiAssistantWidget';

type ActiveRoute =
  | { page: 'home' }
  | { page: 'category'; categoryId: CategoryId | 'all'; query?: string }
  | { page: 'detail'; seriesId: string };

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>({ page: 'home' });
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [route.page, route.page === 'detail' ? route.seriesId : '', route.page === 'category' ? route.categoryId : '']);

  const activeSeries =
    route.page === 'detail'
      ? CATALOG_SERIES.find((s) => s.id === route.seriesId)
      : undefined;

  const activeCategoryId =
    route.page === 'category'
      ? route.categoryId
      : route.page === 'detail' && activeSeries
        ? activeSeries.categoryId
        : undefined;

  const handleAskAssistantForSeries = (series: ProductSeries) => {
    setQueuedPrompt(`Apa kelebihan ${series.name} dan ide selling points untuk customer?`);
    setIsAssistantOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-brown-900">
      {/* Minimalist 3-Zone Top Bar */}
      <header className="bg-canvas border-b border-sand">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setRoute({ page: 'home' })}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-black whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black rounded"
          >
            ASHLEY PRODUCT CATALOGUE
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-brown-600"
          >
            <button
              type="button"
              onClick={() => setRoute({ page: 'home' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-black cursor-pointer ${
                route.page === 'home'
                  ? 'text-black underline underline-offset-4'
                  : 'text-black/75'
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => setRoute({ page: 'category', categoryId: 'station-sofa' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-black cursor-pointer ${
                route.page === 'category' && route.categoryId !== 'all'
                  ? 'text-black underline underline-offset-4'
                  : 'text-black/75'
              }`}
            >
              Kategori
            </button>
            <button
              type="button"
              onClick={() => setRoute({ page: 'category', categoryId: 'all' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-black cursor-pointer ${
                route.page === 'category' && route.categoryId === 'all'
                  ? 'text-black underline underline-offset-4'
                  : 'text-black/75'
              }`}
            >
              Semua Series
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() =>
                route.page === 'home'
                  ? setRoute({ page: 'category', categoryId: 'all' })
                  : setRoute({ page: 'home' })
              }
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {route.page === 'home' ? 'Lihat Katalog' : 'Beranda'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Catalog Content */}
      <main className="flex-1">
        {route.page === 'home' && (
          <HomeView
            onSelectCategory={(categoryId, initialQuery) =>
              setRoute({ page: 'category', categoryId, query: initialQuery })
            }
            onSelectSeries={(seriesId) => setRoute({ page: 'detail', seriesId })}
          />
        )}

        {route.page === 'category' && (
          <CategoryView
            selectedCategoryId={route.categoryId}
            initialQuery={route.query}
            onChangeCategory={(categoryId) =>
              setRoute({ page: 'category', categoryId })
            }
            onSelectSeries={(seriesId) => setRoute({ page: 'detail', seriesId })}
            onBackHome={() => setRoute({ page: 'home' })}
          />
        )}

        {route.page === 'detail' && activeSeries && (
          <SeriesDetailView
            series={activeSeries}
            onBackToCategory={(categoryId) =>
              setRoute({ page: 'category', categoryId })
            }
            onAskAssistantForSeries={handleAskAssistantForSeries}
          />
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="bg-canvas border-t border-sand py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-taupe">
          <p className="font-medium text-brown-700">
            DIGITAL PRODUCT CATALOG — Panduan Resmi Produk Furniture Showroom
          </p>
          <p>6 Kategori Produk · {CATALOG_SERIES.length} Series Resmi</p>
        </div>
      </footer>

      {/* Always-Available Floating AI Product Assistant */}
      <AiAssistantWidget
        isOpen={isAssistantOpen}
        onOpenChange={setIsAssistantOpen}
        activeSeries={activeSeries}
        activeCategoryId={activeCategoryId}
        queuedPrompt={queuedPrompt}
        onClearQueuedPrompt={() => setQueuedPrompt(null)}
      />
    </div>
  );
}
