import { useState, useEffect } from 'react';
import { Search, ArrowLeft, X } from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  CATALOG_SERIES,
  CategoryId,
} from '../data/catalog';
import { CatalogImage } from './CatalogImage';

interface CategoryViewProps {
  selectedCategoryId: CategoryId | 'all';
  initialQuery?: string;
  onChangeCategory: (categoryId: CategoryId | 'all') => void;
  onSelectSeries: (seriesId: string) => void;
  onBackHome: () => void;
}

export function CategoryView({
  selectedCategoryId,
  initialQuery = '',
  onChangeCategory,
  onSelectSeries,
  onBackHome,
}: CategoryViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  const activeCategory =
    selectedCategoryId === 'all'
      ? null
      : CATALOG_CATEGORIES.find((c) => c.id === selectedCategoryId) ?? null;

  const trimmed = searchQuery.trim().toLowerCase();

  const filteredSeries = CATALOG_SERIES.filter((item) => {
    const matchesCategory =
      selectedCategoryId === 'all' || item.categoryIds.includes(selectedCategoryId);
    if (!matchesCategory) return false;
    if (!trimmed) return true;
    return (
      item.name.toLowerCase().includes(trimmed) ||
      item.brand.toLowerCase().includes(trimmed) ||
      item.categoryNames.some((c) => c.toLowerCase().includes(trimmed)) ||
      item.material.upholsteryOrSurface.toLowerCase().includes(trimmed) ||
      item.skus.some(
        (s) =>
          s.sku.toLowerCase().includes(trimmed) ||
          s.configuration.toLowerCase().includes(trimmed)
      )
    );
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12 pb-20 space-y-8">
      {/* Breadcrumb & Header */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-brown-600 hover:text-brown-900 transition-colors cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-6">
          <div>
            <p className="text-xs text-taupe mb-1">
              Katalog Kategori <span aria-hidden="true">·</span>{' '}
              <span className="tabular-nums">{filteredSeries.length} Series</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown-900">
              {activeCategory ? activeCategory.name : 'Semua Series Furniture'}
            </h1>
            {activeCategory && (
              <p className="text-sm text-brown-600 mt-1.5 max-w-2xl">
                {activeCategory.subtitle}
              </p>
            )}
          </div>

          {/* Search Series inside Category */}
          <div className="relative w-full md:w-80 shrink-0">
            <Search
              className="w-4 h-4 text-taupe absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama series atau brand..."
              aria-label="Cari series di kategori ini"
              className="w-full h-11 pl-10 pr-9 bg-canvas border border-sand rounded-lg text-sm text-brown-900 placeholder:text-taupe/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brown-700"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus kata kunci"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-taupe hover:text-brown-900"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Interactive Filter Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          role="tablist"
          aria-label="Filter kategori produk"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategoryId === 'all'}
            onClick={() => onChangeCategory('all')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              selectedCategoryId === 'all'
                ? 'bg-brown-700 text-white'
                : 'bg-beige/80 text-brown-700 hover:bg-sand/70'
            }`}
          >
            Semua
          </button>
          {CATALOG_CATEGORIES.map((category) => {
            const isActive = selectedCategoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeCategory(category.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  isActive
                    ? 'bg-brown-700 text-white'
                    : 'bg-beige/80 text-brown-700 hover:bg-sand/70'
                }`}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Series Grid */}
      {filteredSeries.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredSeries.map((series) => (
            <button
              key={series.id}
              type="button"
              onClick={() => onSelectSeries(series.id)}
              className="group text-left bg-canvas border border-sand rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brown-700 cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-beige">
                <CatalogImage
                  src={series.image}
                  alt={`${series.name} — ${series.brand}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-taupe mb-1">
                    {series.brand} <span aria-hidden="true">·</span> {series.categoryName}
                  </p>
                  <h2 className="text-lg font-semibold text-brown-900">
                    {series.name}
                  </h2>
                  <p className="text-sm text-brown-600 mt-1.5 line-clamp-2 leading-relaxed">
                    {series.tagline}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-sand/70 flex items-center justify-between gap-2 text-xs text-taupe">
                  <span className="tabular-nums truncate">
                    {series.dimensionsSummary.rawDimension
                      ? series.dimensionsSummary.rawDimension
                      : series.dimensionsSummary.width !== null ||
                          series.dimensionsSummary.depth !== null ||
                          series.dimensionsSummary.height !== null
                        ? `${series.dimensionsSummary.width ?? '-'} × ${series.dimensionsSummary.depth ?? '-'} × ${series.dimensionsSummary.height ?? '-'} cm`
                        : 'Dimensi belum tersedia'}
                  </span>
                  <span className="tabular-nums font-medium text-brown-700 whitespace-nowrap shrink-0">
                    {series.skus.length} SKU
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="bg-canvas border border-sand rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-medium text-brown-900">
            Tidak ada series yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
          </p>
          <p className="text-sm text-brown-600">
            Coba periksa ejaan nama series atau lihat semua kategori produk.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 text-sm font-medium bg-brown-700 text-white rounded-lg hover:bg-brown-900 transition-colors cursor-pointer"
            >
              Reset Pencarian
            </button>
            {selectedCategoryId !== 'all' && (
              <button
                type="button"
                onClick={() => onChangeCategory('all')}
                className="px-4 py-2 text-sm font-medium bg-beige text-brown-900 rounded-lg hover:bg-sand transition-colors cursor-pointer"
              >
                Lihat Semua Kategori
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
