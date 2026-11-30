import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { CATALOG_CATEGORIES, CATALOG_SERIES } from "./src/data/catalog.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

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

function buildSystemInstruction(activeSeriesId?: string, activeCategoryId?: string): string {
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/assistant", async (req, res) => {
    try {
      const { messages, activeSeriesId, activeCategoryId } = req.body as {
        messages?: ChatMessageInput[];
        activeSeriesId?: string;
        activeCategoryId?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "Pesan tidak boleh kosong." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error:
            "GEMINI_API_KEY belum terkonfigurasi pada environment variables server.",
        });
      }

      const sanitizedContents = messages
        .filter((m) => m && typeof m.text === "string" && m.text.trim().length > 0)
        .slice(-12)
        .map((m) => ({
          role: m.role === "model" ? "model" : "user",
          parts: [{ text: m.text.trim() }],
        }));

      if (sanitizedContents.length === 0) {
        return res.status(400).json({ error: "Isi pesan tidak valid." });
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
        return res.status(502).json({
          error: "Asisten tidak menghasilkan respons. Silakan coba kembali.",
        });
      }

      return res.json({ reply });
    } catch (err: unknown) {
      console.error("AI Assistant error:", err);
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menghubungi AI Assistant.";
      return res.status(500).json({ error: message });
    }
  });

  const isProd =
    process.env.NODE_ENV === "production" || process.env.RENDER === "true";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (req, res, next) => {
        if (req.path.startsWith("/api/")) {
          return next();
        }
        return res.sendFile(path.join(distPath, "index.html"));
      });
    } else {
      console.warn(
        `Production dist directory not found at ${distPath}. Run "npm run build" first.`
      );
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
