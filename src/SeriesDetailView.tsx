import { ArrowLeft, MessageSquare } from 'lucide-react';
import { CategoryId, ProductSeries } from '../data/catalog';
import { CatalogImage } from './CatalogImage';

interface SeriesDetailViewProps {
  series: ProductSeries;
  onBackToCategory: (categoryId: CategoryId) => void;
  onAskAssistantForSeries: (series: ProductSeries) => void;
}

function formatDimValue(value: number | null): string {
  return value !== null ? `${value} cm` : '-';
}

export function SeriesDetailView({
  series,
  onBackToCategory,
  onAskAssistantForSeries,
}: SeriesDetailViewProps) {
  const hasMaterial = Boolean(
    series.material.upholsteryOrSurface ||
      series.material.frame ||
      series.material.cushionOrCore ||
      series.material.baseOrLegs ||
      series.material.careNotes
  );
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12 pb-24 space-y-12">
      {/* Navigation Back */}
      <div>
        <button
          type="button"
          onClick={() => onBackToCategory(series.categoryId)}
          className="inline-flex items-center gap-2 text-sm font-medium text-brown-600 hover:text-brown-900 transition-colors cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke {series.categoryName}
        </button>
      </div>

      {/* Top Contiguous Overview: Photo + Core Info */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] lg:h-full w-full overflow-hidden rounded-xl border border-sand bg-beige">
            <CatalogImage
              src={series.image}
              alt={`${series.name} — ${series.brand}`}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-taupe">
              <span className="font-medium text-brown-700">{series.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{series.categoryNames.join(', ')}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-brown-900 leading-tight">
              {series.name}
            </h1>

            <p className="text-base font-medium text-brown-700 leading-relaxed">
              {series.tagline}
            </p>

            <div className="pt-2 border-t border-sand">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-taupe mb-2">
                Product Description
              </h2>
              <p className="text-sm sm:text-base text-brown-600 leading-relaxed">
                {series.description}
              </p>
            </div>
          </div>

          {/* Primary Dimensions Callout & AI Context Helper */}
          <div className="space-y-4 pt-4 border-t border-sand">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-taupe mb-2.5">
                Dimensions ({series.dimensionsSummary.configurationLabel})
              </p>
              {series.dimensionsSummary.rawDimension ? (
                <div className="bg-beige/70 border border-sand rounded-lg p-3.5 text-sm font-medium text-brown-900 tabular-nums">
                  {series.dimensionsSummary.rawDimension}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 bg-beige/70 border border-sand rounded-lg p-3.5">
                  <div>
                    <span className="block text-xs text-taupe">Width</span>
                    <span className="text-base sm:text-lg font-semibold text-brown-900 tabular-nums">
                      {formatDimValue(series.dimensionsSummary.width)}
                    </span>
                  </div>
                  <div className="border-l border-sand pl-3">
                    <span className="block text-xs text-taupe">Depth</span>
                    <span className="text-base sm:text-lg font-semibold text-brown-900 tabular-nums">
                      {formatDimValue(series.dimensionsSummary.depth)}
                    </span>
                  </div>
                  <div className="border-l border-sand pl-3">
                    <span className="block text-xs text-taupe">Height</span>
                    <span className="text-base sm:text-lg font-semibold text-brown-900 tabular-nums">
                      {formatDimValue(series.dimensionsSummary.height)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onAskAssistantForSeries(series)}
              className="w-full min-h-[44px] px-4 py-2.5 bg-brown-700 hover:bg-brown-900 text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              Tanya AI Assistant tentang {series.name}
            </button>
          </div>
        </div>
      </section>

      {/* Material & Product Specifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-8 border-t border-sand">
        {/* Material */}
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown-900">
            Material
          </h2>
          {hasMaterial ? (
            <dl className="divide-y divide-sand border-y border-sand bg-canvas rounded-lg px-4">
              {series.material.upholsteryOrSurface && (
                <div className="py-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-taupe mb-1">
                    Pelapis / Permukaan Utama
                  </dt>
                  <dd className="text-sm text-brown-900 leading-relaxed">
                    {series.material.upholsteryOrSurface}
                  </dd>
                </div>
              )}
              {series.material.frame && (
                <div className="py-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-taupe mb-1">
                    Rangka &amp; Konstruksi
                  </dt>
                  <dd className="text-sm text-brown-900 leading-relaxed">
                    {series.material.frame}
                  </dd>
                </div>
              )}
              {series.material.cushionOrCore && (
                <div className="py-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-taupe mb-1">
                    Inti Bantalan / Struktur Tambahan
                  </dt>
                  <dd className="text-sm text-brown-900 leading-relaxed">
                    {series.material.cushionOrCore}
                  </dd>
                </div>
              )}
              {series.material.baseOrLegs && (
                <div className="py-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-taupe mb-1">
                    Kaki &amp; Alas
                  </dt>
                  <dd className="text-sm text-brown-900 leading-relaxed">
                    {series.material.baseOrLegs}
                  </dd>
                </div>
              )}
              {series.material.careNotes && (
                <div className="py-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-taupe mb-1">
                    Panduan Perawatan
                  </dt>
                  <dd className="text-sm text-brown-600 leading-relaxed">
                    {series.material.careNotes}
                  </dd>
                </div>
              )}
            </dl>
          ) : (
            <div className="border border-sand bg-canvas rounded-lg p-4 text-sm text-taupe">
              Detail material belum tercantum di data sheet saat ini.
            </div>
          )}
        </div>

        {/* Product Specifications */}
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown-900">
            Product Specifications
          </h2>
          <dl className="divide-y divide-sand border-y border-sand bg-canvas rounded-lg px-4">
            {series.specifications.map((spec) => (
              <div
                key={spec.label}
                className="py-3.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4"
              >
                <dt className="text-sm text-taupe">{spec.label}</dt>
                <dd className="text-sm font-medium text-brown-900 sm:text-right tabular-nums">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Features & Advantages */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 pt-8 border-t border-sand">
        <div className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown-900">
            Features
          </h2>
          {series.features.length > 0 ? (
            <ul className="space-y-3">
              {series.features.map((feature, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 text-sm sm:text-base text-brown-900 leading-relaxed"
                >
                  <span className="font-mono text-xs text-taupe pt-1 tabular-nums shrink-0">
                    0{index + 1}.
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-taupe">
              Fitur produk belum tercantum di data sheet saat ini.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown-900">
            Advantages
          </h2>
          {series.advantages.length > 0 ? (
            <ul className="space-y-3">
              {series.advantages.map((advantage, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 text-sm sm:text-base text-brown-900 leading-relaxed"
                >
                  <span className="font-mono text-xs text-brown-700 font-medium pt-1 tabular-nums shrink-0">
                    0{index + 1}.
                  </span>
                  <span>{advantage}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-taupe">
              Kolom USP / Keunggulan Produk belum diisi pada Google Sheets untuk series ini.
            </p>
          )}
        </div>
      </section>

      {/* Daftar SKU & Dimensions */}
      <section className="space-y-4 pt-8 border-t border-sand">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown-900">
            Daftar SKU &amp; Konfigurasi Produk
          </h2>
          <p className="text-sm text-brown-600 mt-1">
            Ukuran lengkap Width, Depth, dan Height dalam satuan sentimeter (cm) untuk setiap konfigurasi.
          </p>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block bg-canvas border border-sand rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-sand bg-beige/60 text-xs font-semibold uppercase tracking-wider text-taupe">
                <th className="py-3.5 px-4">Kode SKU</th>
                <th className="py-3.5 px-4">Konfigurasi</th>
                <th className="py-3.5 px-4 text-right">Width</th>
                <th className="py-3.5 px-4 text-right">Depth</th>
                <th className="py-3.5 px-4 text-right">Height</th>
                <th className="py-3.5 px-4">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand text-sm">
              {series.skus.map((item) => (
                <tr key={item.sku} className="hover:bg-beige/30 transition-colors">
                  <td className="py-4 px-4 font-mono text-xs font-medium text-brown-700 whitespace-nowrap">
                    {item.sku}
                  </td>
                  <td className="py-4 px-4 font-medium text-brown-900">
                    {item.configuration}
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-brown-900 whitespace-nowrap">
                    {formatDimValue(item.width)}
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-brown-900 whitespace-nowrap">
                    {formatDimValue(item.depth)}
                  </td>
                  <td className="py-4 px-4 text-right tabular-nums text-brown-900 whitespace-nowrap">
                    {formatDimValue(item.height)}
                  </td>
                  <td className="py-4 px-4 text-brown-600 text-xs sm:text-sm">
                    {item.note || item.categoryName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {series.skus.map((item) => (
            <div
              key={item.sku}
              className="bg-canvas border border-sand rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-medium text-brown-700">
                    {item.sku}
                  </p>
                  <p className="text-sm font-semibold text-brown-900 mt-0.5">
                    {item.configuration}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-sand/70 text-xs">
                <div>
                  <span className="text-taupe block">Width</span>
                  <span className="font-semibold text-brown-900 tabular-nums">
                    {formatDimValue(item.width)}
                  </span>
                </div>
                <div>
                  <span className="text-taupe block">Depth</span>
                  <span className="font-semibold text-brown-900 tabular-nums">
                    {formatDimValue(item.depth)}
                  </span>
                </div>
                <div>
                  <span className="text-taupe block">Height</span>
                  <span className="font-semibold text-brown-900 tabular-nums">
                    {formatDimValue(item.height)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-brown-600 pt-1">
                {item.note || item.categoryName}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
