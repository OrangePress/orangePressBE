const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiError(error) {
  const status = error?.status || error?.code;

  return status === 429 || status === 500 || status === 503;
}

async function generateContentWithRetry({ ai, prompt, maxRetries = 3 }) {
  const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];

  let lastError;

  for (const model of models) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        });
      } catch (error) {
        lastError = error;

        if (!isRetryableGeminiError(error)) {
          throw error;
        }

        const delay = 1000 * Math.pow(2, attempt - 1);

        console.warn(
          `Gemini error ${error.status || error.code}. Retry ${attempt}/${maxRetries} model ${model} dalam ${delay}ms`,
        );

        await sleep(delay);
      }
    }
  }

  throw lastError;
}

function detectISBN(text) {
  const lines = String(text || "").split(/\r?\n/);

  const isbnLines = lines.filter((line) => /ISBN(?:-1[03])?/i.test(line));

  const detectedNumbers = [];

  isbnLines.forEach((line) => {
    const candidates =
      line.match(/(?:97[89][-\s]?)?[0-9][0-9-\s]{8,}[0-9X]/gi) || [];

    candidates.forEach((candidate) => {
      const cleaned = candidate.replace(/[^0-9X]/gi, "").trim();

      if (cleaned.length === 10 || cleaned.length === 13) {
        detectedNumbers.push(cleaned);
      }
    });
  });

  const uniqueNumbers = [...new Set(detectedNumbers)];

  const hasIsbnField = isbnLines.length > 0;

  return {
    found: uniqueNumbers.length > 0,
    hasIsbnField,
    numbers: uniqueNumbers,
    label:
      uniqueNumbers.length > 0
        ? "Nomor ISBN terdeteksi"
        : hasIsbnField
          ? "Kolom ISBN tersedia, tetapi nomor ISBN belum terisi"
          : "Tidak ada nomor ISBN terdeteksi",
    note:
      uniqueNumbers.length > 0
        ? "Naskah memiliki nomor ISBN dan perlu diverifikasi oleh admin/reviewer."
        : hasIsbnField
          ? "Terdapat label ISBN di naskah, tetapi belum ada nomor ISBN yang valid."
          : "Tidak ditemukan label maupun nomor ISBN pada naskah.",
  };
}

function inferFieldAndReviewer({ title, categoryType, synopsis, text }) {
  const combinedText = `
    ${title || ""}
    ${categoryType || ""}
    ${synopsis || ""}
    ${text || ""}
  `.toLowerCase();

  if (
    combinedText.includes("bisnis") ||
    combinedText.includes("pemasaran") ||
    combinedText.includes("marketing") ||
    combinedText.includes("manajemen")
  ) {
    return {
      field: "Bisnis & Pemasaran",
      reviewer: "Bapak Bambang",
      expertise: "Manajemen Pemasaran",
      note: "Reviewer bersifat contoh/simulasi.",
    };
  }

  if (
    combinedText.includes("informatika") ||
    combinedText.includes("sistem informasi") ||
    combinedText.includes("artificial intelligence") ||
    combinedText.includes("machine learning") ||
    combinedText.includes("data mining") ||
    combinedText.includes("website") ||
    combinedText.includes("aplikasi")
  ) {
    return {
      field: "Teknologi Informasi",
      reviewer: "Bapak Andi",
      expertise: "Informatika dan Sistem Cerdas",
      note: "Reviewer bersifat contoh/simulasi.",
    };
  }

  if (
    combinedText.includes("pendidikan") ||
    combinedText.includes("pembelajaran") ||
    combinedText.includes("kurikulum") ||
    combinedText.includes("siswa") ||
    combinedText.includes("mahasiswa")
  ) {
    return {
      field: "Pendidikan",
      reviewer: "Ibu Sari",
      expertise: "Teknologi Pendidikan",
      note: "Reviewer bersifat contoh/simulasi.",
    };
  }

  return {
    field: "Umum / Multidisiplin",
    reviewer: "Reviewer Akademik Umum",
    expertise: "Evaluasi Naskah Akademik",
    note: "Reviewer bersifat contoh/simulasi.",
  };
}

function calculateChecklistScore(checklistEvaluation = []) {
  let total = 0;
  let score = 0;

  checklistEvaluation.forEach((section) => {
    if (!Array.isArray(section.items)) return;

    section.items.forEach((item) => {
      total += 1;

      if (item.status === "pass") {
        score += 1;
      } else if (item.status === "partial") {
        score += 0.5;
      }
    });
  });

  if (total === 0) return 0;

  return Math.round((score / total) * 100);
}

function getFinalRecommendation(score) {
  if (score >= 80) {
    return {
      label: "✔️ Lanjut Review",
      decision: "Lanjut Review",
      reason:
        "Naskah memenuhi ambang batas minimal evaluasi awal sehingga dapat dilanjutkan ke reviewer manusia.",
    };
  }

  return {
    label: "❌ Revisi / Ditolak",
    decision: "Revisi / Ditolak",
    reason:
      "Naskah belum memenuhi ambang batas minimal evaluasi awal sehingga perlu revisi sebelum dilanjutkan.",
  };
}

exports.generateEditorialRecommendation = async (text, metadata = {}) => {
  if (!text || text.trim().length < 50) {
    throw new Error("Isi naskah terlalu sedikit atau tidak terbaca.");
  }

  const isbnDetection = detectISBN(text);

  const fieldAndReviewer = inferFieldAndReviewer({
    title: metadata.title,
    categoryType: metadata.categoryType,
    synopsis: metadata.synopsis,
    text,
  });

  const prompt = `
Anda adalah AI Co-Reviewer untuk sistem manajemen publisher buku, skripsi, dan jurnal.

Tugas Anda:
Membaca isi naskah dan mengevaluasi kualitas awal naskah berdasarkan checklist akademik serta hasil pengecekan kesesuaian template Word.

PENTING:
- AI hanya memberikan evaluasi awal.
- Keputusan akhir tetap dilakukan oleh reviewer manusia.
- Jangan menyatakan naskah diterima secara final.
- Gunakan hasil pengecekan template Word sebagai dasar catatan kesesuaian template.
- Jika aspek tidak dapat dicek dari teks, gunakan status "unknown".
- Output harus berupa JSON valid.
- Jangan gunakan markdown.
- Jangan gunakan teks tambahan di luar JSON.

Format JSON wajib:
{
  "summary": "",
  "initialQualityNotes": "",
  "reviewerFocus": "",
  "initialIssues": "",
  "checklistEvaluation": []
}

Penjelasan field:
1. summary:
Ringkasan singkat isi naskah dalam 1 paragraf. Jelaskan topik utama, tujuan isi, dan gambaran umum naskah.

2. initialQualityNotes:
Catatan awal tentang kualitas struktur, kejelasan isi, bahasa, dan referensi. Jelaskan apakah naskah sudah rapi, mudah dipahami, dan memiliki dukungan referensi yang memadai.

3. reviewerFocus:
String atau paragraf berisi fokus utama yang perlu diperhatikan reviewer manusia saat melakukan review lanjutan. Jangan gunakan poin-poin.

4. initialIssues:
String atau paragraf berisi potensi masalah awal seperti referensi tidak konsisten, bagian kurang jelas, struktur belum rapi, bahasa kurang efektif, atau bagian template yang belum sesuai. Jangan gunakan poin-poin.

5. checklistEvaluation:
Array checklist evaluasi. Jika belum bisa dinilai, boleh dikosongkan atau gunakan status "unknown".

Hasil pengecekan kesesuaian dengan template Word:
${JSON.stringify(metadata.templateCompatibility || {}, null, 2)}

Metadata naskah:
Judul: ${metadata.title || "-"}
Jenis ISBN: ${metadata.isbnType || "-"}
Harapan ISBN: ${metadata.hopeIsbnType || "-"}
Kelompok pembaca: ${metadata.readerGroup || "-"}
Jenis perpustakaan: ${metadata.libraryType || "-"}
Kategori: ${metadata.categoryType || "-"}
Jumlah halaman: ${metadata.pageCount || "-"}
Sinopsis: ${metadata.synopsis || "-"}

Isi naskah:
"""
${text.slice(0, 50000)}
"""
`;

  const response = await generateContentWithRetry({
    ai,
    prompt,
    maxRetries: 3,
  });
  const rawText = response.text;

  let aiResult;

  try {
    aiResult = JSON.parse(rawText);
  } catch (error) {
    throw new Error("Response Gemini bukan JSON valid: " + rawText);
  }

  const templateScore = metadata.templateCompatibility?.score || 0;
  const finalRecommendation = getFinalRecommendation(templateScore);

  return {
    summary:
      aiResult.summary || "Ringkasan naskah belum berhasil dibuat oleh AI.",

    initialQualityNotes:
      aiResult.initialQualityNotes || "Catatan kualitas awal belum tersedia.",

    reviewerFocus:
      aiResult.reviewerFocus ||
      "Reviewer perlu meninjau kesesuaian isi, struktur, bahasa, referensi, dan kelengkapan naskah.",

    initialIssues:
      aiResult.initialIssues ||
      "Belum ada masalah awal yang berhasil diidentifikasi secara otomatis.",

    templateCompatibility: metadata.templateCompatibility || {
      score: templateScore,
      label: `${templateScore}%`,
      assessedAspects: "struktur dokumen berdasarkan file template Word",
      description: "Template belum berhasil dievaluasi.",
      matchedSections: [],
      missingSections: [],
    },

    checklistEvaluation: aiResult.checklistEvaluation || [],

    isbnDetection,

    fieldAndReviewer,

    finalRecommendation,

    temporaryRecommendation: finalRecommendation.label,

    generatedAt: new Date(),
    model: "gemini-2.5-flash",
  };
};
