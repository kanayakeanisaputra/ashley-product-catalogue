import { useState, useRef, useEffect } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  CATALOG_SERIES,
  CategoryId,
  ProductSeries,
} from '../data/catalog';
import { CatalogImage } from './CatalogImage';

interface HomeViewProps {
  onSelectCategory: (categoryId: CategoryId | 'all', initialQuery?: string) => void;
  onSelectSeries: (seriesId: string) => void;
}

export function HomeView({ onSelectCategory, onSelectSeries }: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const matchingSeries: ProductSeries[] = trimmedQuery
    ? CATALOG_SERIES.filter(
        (item) =>
          item.name.toLowerCase().includes(trimmedQuery) ||
          item.brand.toLowerCase().includes(trimmedQuery) ||
          item.categoryNames.some((c) => c.toLowerCase().includes(trimmedQuery)) ||
          item.skus.some(
            (sku) =>
              sku.sku.toLowerCase().includes(trimmedQuery) ||
              sku.configuration.toLowerCase().includes(trimmedQuery)
          )
      )
    : [];

  const categoryCounts = CATALOG_CATEGORIES.reduce<Record<string, number>>((acc, cat) => {
    acc[cat.id] = CATALOG_SERIES.filter((s) => s.categoryIds.includes(cat.id)).length;
    return acc;
  }, {});

  const featuredSeries = ['abney-7', 'brise-2', 'beaconfield']
    .map((id) => CATALOG_SERIES.find((s) => s.id === id))
    .filter((s): s is ProductSeries => Boolean(s));

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedQuery) return;
    if (matchingSeries.length === 1) {
      onSelectSeries(matchingSeries[0].id);
      return;
    }
    setIsDropdownOpen(false);
    onSelectCategory('all', searchQuery.trim());
  };

  return (
    <div className="space-y-12 md:space-y-16 pb-16">
      {/* Hero & Direct Series Search */}
      <section className="bg-beige/70 border-b border-sand">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16 bg-[#f88d2a]">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-[#000000] leading-[1.08] mb-4">
              DIGITAL PRODUCT CATALOG
            </h1>
            <p className="text-sm sm:text-base text-[#040200] leading-relaxed mb-8 max-w-xl">
              Cari setiap spesifikasi produk by Kategori / Series !
            </p>
          </div>

          {/* Direct Series Search */}
          <div ref={searchContainerRef} className="relative max-w-xl">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search
                className="w-4 h-4 text-taupe absolute left-4 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onFocus={() => setIsDropdownOpen(true)}
                placeholder="Cari series langsung, mis. Abney, Brise, Kellan..."
                aria-label="Cari nama series atau kode SKU"
                className="w-full h-12 sm:h-13 pl-11 pr-24 bg-canvas border border-sand rounded-lg text-sm sm:text-base text-brown-900 placeholder:text-taupe/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brown-700 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsDropdownOpen(false);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-20 p-1.5 text-taupe hover:text-brown-900 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="absolute right-1.5 h-9 sm:h-10 px-4 bg-black hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cari
              </button>
            </form>

            {/* Instant Search Dropdown */}
            {isDropdownOpen && trimmedQuery.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-canvas border border-sand rounded-lg shadow-lg z-30 overflow-hidden">
                {matchingSeries.length > 0 ? (
                  <div>
                    <div className="px-4 py-2.5 border-b border-sand/80 text-xs text-taupe flex items-center justify-between">
                      <span>Hasil series ({matchingSeries.length})</span>
                      <span>Klik untuk buka detail</span>
                    </div>
                    <ul className="divide-y divide-sand/60 max-h-80 overflow-y-auto">
                      {matchingSeries.map((series) => (
                        <li key={series.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setIsDropdownOpen(false);
                              onSelectSeries(series.id);
                            }}
                            className="w-full flex items-center gap-3.5 px-4 py-3 hover:bg-beige/60 text-left transition-colors cursor-pointer"
                          >
                            <CatalogImage
                              src={series.image}
                              alt={series.name}
                              className="w-16 h-12 object-cover rounded shrink-0 bg-beige"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-brown-900 truncate">
                                {series.name}
                              </p>
                              <p className="text-xs text-brown-600 truncate">
                                {series.brand} <span aria-hidden="true">·</span>{' '}
                                {series.categoryName}
                              </p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-taupe shrink-0" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="px-4 py-6 text-center text-sm text-brown-600">
                    Series &ldquo;{searchQuery}&rdquo; belum ditemukan di katalog resmi.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Kategori Produk dalam Bentuk Gambar */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown-900">
              Kategori Produk
            </h2>
            <p className="text-sm text-brown-600 mt-1">
              Pilih kategori untuk melihat seluruh series yang tersedia.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="text-sm font-medium text-brown-700 hover:text-brown-900 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Semua Series
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          {CATALOG_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className="group text-left bg-canvas border border-sand rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brown-700 cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-beige">
                <CatalogImage
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-3.5 sm:p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base sm:text-lg font-semibold text-brown-900 truncate">
                    {category.name}
                  </h3>
                  <span className="text-xs text-taupe tabular-nums whitespace-nowrap shrink-0">
                    {categoryCounts[category.id] ?? 0} Series
                  </span>
                </div>
                <p className="hidden sm:block text-xs text-brown-600 mt-1.5 line-clamp-2 leading-relaxed">
                  {category.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Sorotan Series Utama */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-2 border-t border-sand/70">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8 pt-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown-900">
              Sorotan Series Showroom
            </h2>
            <p className="text-sm text-brown-600 mt-1">
              Akses cepat detail produk untuk series yang paling sering ditanyakan customer.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-8">
          {featuredSeries.map((series) => (
            <button
              key={series.id}
              type="button"
              onClick={() => onSelectSeries(series.id)}
              className="group text-left bg-canvas border border-sand rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brown-700 cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-beige">
                <CatalogImage
                  src={series.image}
                  alt={`${series.name} — ${series.brand}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4 sm:p-5">
                <p className="text-xs text-taupe mb-1">
                  {series.brand} <span aria-hidden="true">·</span> {series.categoryName}
                </p>
                <h3 className="text-lg font-semibold text-brown-900">{series.name}</h3>
                <p className="text-xs sm:text-sm text-brown-600 mt-1.5 line-clamp-2 leading-relaxed">
                  {series.tagline}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
