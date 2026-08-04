const fs = require("fs");
const mammoth = require("mammoth");

async function extractTextFromDocxBuffer(buffer) {
  const result = await mammoth.extractRawText({ buffer });
  return result.value || "";
}

function normalizeText(text) {
  return String(text || "")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function hasAnyPattern(text, patterns) {
  return patterns.some((pattern) => {
    if (pattern instanceof RegExp) {
      return pattern.test(text);
    }

    return text.includes(pattern);
  });
}

function detectRequiredSections(text) {
  const lowerText = normalizeText(text);

  const rules = [
    {
      key: "cover",
      label: "Cover / Halaman Judul",
      patterns: ["penulis", "penerbit", "pt. penerbit buku pedia"],
      weight: 8,
    },
    {
      key: "redaksi",
      label: "Halaman Redaksi",
      patterns: [
        "editor",
        "penyunting",
        "desain sampul",
        "penerbit",
        "redaksi",
      ],
      weight: 8,
    },
    {
      key: "isbn",
      label: "Informasi ISBN",
      patterns: ["isbn"],
      weight: 5,
    },
    {
      key: "prakata",
      label: "PRAKATA",
      patterns: ["prakata", "kata pengantar"],
      weight: 8,
    },
    {
      key: "daftar_isi",
      label: "DAFTAR ISI",
      patterns: [
        "daftar isi",
        "daftar konten",
        "isi buku",
        "table of contents",
        /d\s*a\s*f\s*t\s*a\s*r\s+i\s*s\s*i/i,
      ],
      weight: 8,
    },
    {
      key: "bab",
      label: "BAB",
      patterns: ["bab 1", "bab i", "bab 2", "bab ii"],
      weight: 12,
    },
    {
      key: "pendahuluan",
      label: "Pendahuluan",
      patterns: ["pendahuluan"],
      weight: 5,
    },
    {
      key: "tujuan_instruksional",
      label: "Tujuan Instruksional dan Capaian Pembelajaran",
      patterns: [
        "tujuan instruksional",
        "capaian pembelajaran",
        "tujuan intruksional",
      ],
      weight: 6,
    },
    {
      key: "uraian_materi",
      label: "Uraian Materi / Pembahasan Materi",
      patterns: ["uraian materi", "pembahasan materi"],
      weight: 6,
    },
    {
      key: "rangkuman",
      label: "Rangkuman Materi",
      patterns: ["rangkuman materi"],
      weight: 5,
    },
    {
      key: "latihan",
      label: "Latihan",
      patterns: ["latihan"],
      weight: 5,
    },
    {
      key: "tabel",
      label: "Tabel Bernomor",
      patterns: ["tabel 1.1", "tabel 1.2", "tabel 1.3"],
      weight: 5,
    },
    {
      key: "gambar",
      label: "Gambar Bernomor",
      patterns: ["gambar 1.1"],
      weight: 5,
    },
    {
      key: "daftar_pustaka",
      label: "DAFTAR PUSTAKA",
      patterns: ["daftar pustaka", "referensi"],
      weight: 8,
    },
    {
      key: "glosarium",
      label: "GLOSARIUM",
      patterns: ["glosarium"],
      weight: 4,
    },
    {
      key: "kredit_gambar",
      label: "KREDIT GAMBAR",
      patterns: ["kredit gambar"],
      weight: 3,
    },
    {
      key: "indeks",
      label: "INDEKS",
      patterns: ["indeks"],
      weight: 4,
    },
    {
      key: "tentang_penulis",
      label: "TENTANG PENULIS / Profil Penulis",
      patterns: ["tentang penulis", "profil penulis"],
      weight: 5,
    },
  ];

  return rules.map((rule) => {
    const found = hasAnyPattern(lowerText, rule.patterns);

    return {
      key: rule.key,
      label: rule.label,
      found,
      weight: rule.weight,
    };
  });
}

function checkFormattingInstruction(text) {
  const lowerText = normalizeText(text);

  return {
    font: {
      expected: "Calibri",
      foundInstruction: lowerText.includes("calibri"),
    },
    fontSize: {
      expected: "11",
      foundInstruction:
        lowerText.includes("ukuran 11") ||
        lowerText.includes("font calibri, ukuran 11"),
    },
    spacing: {
      expected: "1",
      foundInstruction:
        lowerText.includes("spasi 1") || lowerText.includes("line spacing"),
    },
    margin: {
      expected: "Atas-bawah 2 cm, kiri-kanan 1,5 cm",
      foundInstruction:
        lowerText.includes("margin atas dan bawah 2 cm") ||
        lowerText.includes("margin kiri dan kanan 1,5 cm"),
    },
    bookSize: {
      expected: "15,5 x 23 cm",
      foundInstruction:
        lowerText.includes("15,5 x 23") || lowerText.includes("15.5 x 23"),
    },
  };
}

function calculateTemplateScore(templateSections, manuscriptSections) {
  let totalWeight = 0;
  let achievedWeight = 0;

  const matchedSections = [];
  const missingSections = [];

  templateSections.forEach((templateSection) => {
    if (!templateSection.found) return;

    totalWeight += templateSection.weight;

    const manuscriptSection = manuscriptSections.find(
      (section) => section.key === templateSection.key,
    );

    if (manuscriptSection?.found) {
      achievedWeight += templateSection.weight;
      matchedSections.push(templateSection.label);
    } else {
      missingSections.push(templateSection.label);
    }
  });

  const score =
    totalWeight > 0 ? Math.round((achievedWeight / totalWeight) * 100) : 0;

  return {
    score,
    label: `${score}%`,
    totalWeight,
    achievedWeight,
    matchedSections,
    missingSections,
    description:
      score >= 80
        ? "Struktur utama naskah sudah sesuai dengan template buku."
        : "Struktur naskah masih perlu disesuaikan dengan template buku.",
  };
}

exports.evaluateTemplateCompatibility = async ({
  templateBuffer,
  manuscriptBuffer,
}) => {
  if (!templateBuffer) {
    throw new Error("Template Word tidak ditemukan.");
  }

  if (!manuscriptBuffer) {
    throw new Error("File naskah tidak ditemukan atau buffer kosong.");
  }

  const templateText = await extractTextFromDocxBuffer(templateBuffer);
  const manuscriptText = await extractTextFromDocxBuffer(manuscriptBuffer);

  const templateSections = detectRequiredSections(templateText);
  const manuscriptSections = detectRequiredSections(manuscriptText);

  const scoreResult = calculateTemplateScore(
    templateSections,
    manuscriptSections,
  );

  return {
    score: scoreResult.score,
    label: scoreResult.label,
    assessedAspects:
      "struktur buku, halaman redaksi, prakata, daftar isi, bab, tabel, gambar, daftar pustaka, glosarium, indeks, dan profil penulis",
    description: scoreResult.description,
    matchedSections: scoreResult.matchedSections,
    missingSections: scoreResult.missingSections,
    formattingInstruction: checkFormattingInstruction(templateText),
    templateSections,
    manuscriptSections,
  };
};
