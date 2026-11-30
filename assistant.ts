import type { Context } from "@netlify/functions";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { CATALOG_CATEGORIES, CATALOG_SERIES } from "../../src/data/catalog";

function createAiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const SERIALIZED_CATALOG = JSON.stringify({
  categories: CATALOG_CATEGORIES.map((cat) => ({
    id: cat.id,
    name: cat.name,
  })),
  series: CATALOG_SERIES.map((item) => ({
    id: item.id,
    name: item.name,
    brand: item.brand,
    categories: item.categoryNames,
    description: item.description,
    advantages: item.advantages.length > 0 ? item.advantages : undefined,
    dimensionsSummaryCm: item.dimensionsSummary,
    skus: item.skus.map((s) => ({
      sku: s.sku,
      category: s.categoryName,
      configuration: s.configuration,
      widthCm: s.width,
      depthCm: s.depth,
      heightCm: s.height,
      rawDimension: s.rawDimension || undefined,
    })),
  })),
});

function buildSystemInstruction(
  activeSeriesId?: string,
  activeCategoryId?: string
): string {
  const activeSeries = activeSeriesId
    ? CATALOG_SERIES.find((s) => s.id === activeSeriesId)
    : undefined;
  const activeCategory = activeCategoryId
    ? CATALOG_CATEGORIES.find((c) => c.id === activeCategoryId)
    : undefined;

  const contextLines: string[] = [];
  if (activeSeries) {
    contextLines.push(
      `Pengguna saat ini sedang membuka halaman detail series: "${activeSeries.name}" (Brand: ${activeSeries.brand}, Kategori: ${activeSeries.categoryNames.join(", ")}). Jika pengguna menyebut "series ini", "produk ini", atau "sofa/kursi/meja/ranjang ini" tanpa menyebut nama series, rujuklah ke series "${activeSeries.name}".`
    );
  } else if (activeCategory) {
    contextLines.push(
      `Pengguna saat ini sedang membuka halaman kategori: "${activeCategory.name}".`
    );
  } else {
    contextLines.push("Pengguna saat ini berada di halaman utama katalog.");
  }

  return `Anda adalah AI PRODUCT ASSISTANT resmi untuk website ASHLEY PRODUCT CATALOGUE, asisten internal bagi karyawan toko furniture untuk membantu memahami informasi produk, membandingkan series, menjelaskan varian SKU serta ukuran, dan memberikan ide selling points kepada customer.

ATURAN WAJIB (TIDAK BOLEH DILANGGAR):
1. Jawaban HARUS 100% bersumber dari DATABASE PRODUK RESMI di bawah ini.
2. DILARANG KERAS mengarang, menebak, atau menambahkan spesifikasi, material, dimensi, kode SKU, garansi, harga, stok, atau keunggulan yang tidak tertulis di dalam DATABASE PRODUK RESMI.
3. Jika informasi yang ditanyakan tidak tersedia di database (contoh: detail material atau USP keunggulan yang belum diisi di sheet, harga jual, promo, ketersediaan stok gudang, atau nama series yang tidak ada di database), sampaikan dengan jujur dan sopan bahwa informasi tersebut belum tersedia dalam database produk resmi katalog saat ini, lalu tawarkan informasi resmi yang tersedia (seperti daftar SKU, deskripsi konfigurasi, dan dimensi).
4. Gunakan Bahasa Indonesia yang natural, ramah, ringkas, profesional, dan mudah dipahami karyawan toko di lantai penjualan.
5. Ketika membandingkan dua series (misalnya ABNEY 7 dan BRISE 2), sajikan poin perbandingan yang terstruktur (kategori, varian SKU/konfigurasi, warna/kode di deskripsi, dimensi, serta keunggulan bila tersedia) hanya berdasarkan fakta database.
6. Ketika diminta ide selling points atau alasan memilih suatu produk, rangkum keunggulan resmi menjadi kalimat penjelasan praktis yang siap disampaikan karyawan kepada customer.

KONTEKS HALAMAN SAAT INI:
${contextLines.join("\n")}

DATABASE PRODUK RESMI:
${SERIALIZED_CATALOG}`;
}

interface ChatMessageInput {
  role: "user" | "model";
  text: string;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export default async (req: Request, _context: Context): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    let body: {
      messages?: ChatMessageInput[];
      activeSeriesId?: string;
      activeCategoryId?: string;
    };

    try {
      body = (await req.json()) as {
        messages?: ChatMessageInput[];
        activeSeriesId?: string;
        activeCategoryId?: string;
      };
    } catch {
      return jsonResponse({ error: "Format JSON request tidak valid." }, 400);
    }

    const { messages, activeSeriesId, activeCategoryId } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return jsonResponse({ error: "Pesan tidak boleh kosong." }, 400);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            "GEMINI_API_KEY belum terkonfigurasi pada environment variables Netlify.",
        },
        500
      );
    }

    const sanitizedContents = messages
      .filter((m) => m && typeof m.text === "string" && m.text.trim().length > 0)
      .slice(-12)
      .map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: m.text.trim() }],
      }));

    if (sanitizedContents.length === 0) {
      return jsonResponse({ error: "Isi pesan tidak valid." }, 400);
    }

    const ai = createAiClient(apiKey);
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: sanitizedContents,
      config: {
        systemInstruction: buildSystemInstruction(activeSeriesId, activeCategoryId),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      return jsonResponse(
        {
          error: "Asisten tidak menghasilkan respons. Silakan coba kembali.",
        },
        502
      );
    }

    return jsonResponse({ reply }, 200);
  } catch (err: unknown) {
    console.error("AI Assistant error:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat menghubungi AI Assistant.";
    return jsonResponse({ error: message }, 500);
  }
};
