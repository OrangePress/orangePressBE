const Payment = require("../models/payments.js");
const Agreement = require("../models/agreement.js");
const Manuscript = require("../models/manuscript.js");
const Package = require("../models/packages.js");
const uploadToSupabase = require("../utils/uploadToSupabase");
const User = require("../models/user.js");
const { extractTextFromFile } = require("../services/extractTextService");
const {
  generateEditorialRecommendation,
} = require("../services/geminiEditorialService");

const fs = require("fs");
const path = require("path");

const {
  evaluateTemplateCompatibility,
} = require("../services/templateEvaluatorService");
/**
 * 1. Pilih Paket & Upload Bukti Pembayaran
 */
exports.createPayment = async (req, res) => {
  const { packageId, bankName, accountNumber, accountHolder } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: "Bukti pembayaran wajib diupload" });
  }

  // Upload bukti pembayaran
  let proofUrl;
  try {
    proofUrl = await uploadToSupabase(req.file, "payments");
  } catch (error) {
    console.error("Upload failed:", error);
    return res
      .status(500)
      .json({ message: "Gagal mengupload bukti pembayaran" });
  }

  // Cek apakah user sudah memiliki pembayaran PENDING untuk paket yang sama
  const existingPendingPayment = await Payment.findOne({
    userId: req.user.id,
    packageId: packageId,
    status: "Pending", // atau sesuaikan dengan status yang relevan
  });

  if (existingPendingPayment) {
    return res.status(400).json({
      message:
        "Anda sudah memiliki permintaan pembayaran untuk paket ini yang sedang diproses. Silakan tunggu konfirmasi atau pilih paket lain.",
    });
  }

  // Buat pembayaran baru
  const payment = await Payment.create({
    userId: req.user.id,
    packageId,
    bankName,
    accountNumber,
    accountHolder,
    paymentProofUrl: proofUrl,
    status: "Pending", // pastikan default status-nya "Pending"
  });

  // Update user dengan paymentId (opsional, tergantung kebutuhan bisnis)
  await User.findByIdAndUpdate(req.user.id, { paymentId: payment._id });

  res.status(201).json({
    message: "Pembayaran berhasil dikirim",
    payment,
  });
};

/**
 * 2. Upload Perjanjian Kerja Sama
 */
exports.uploadAgreement = async (req, res) => {
  const agreementUrl = await uploadToSupabase(req.file, "agreements");

  const agreement = await Agreement.create({
    userId: req.user.id,
    paymentId: req.params.paymentId,
    agreementUrl,
  });

  res.json({
    message: "Perjanjian berhasil diupload",
    agreement,
  });
};

/**
 * 3. Upload Naskah Buku
 */
exports.uploadManuscript = async (req, res) => {
  try {
    // --- 1. Parse & Validasi Data Teks ---
    const {
      title,
      isbnType,
      hopeIsbnType,
      readerGroup,
      libraryType,
      categoryType,
      needKdt,
      hasIllustration,
      pageCount,
      bookHeightCm,
      seriesName,
      synopsis,
      dummyBookUrl,
    } = req.body;

    const userId = req.user.id;

    // Check if payment status is Approved
    const payment = await Payment.findOne({ userId }).sort({
      createdAt: -1,
    });

    if (!payment || payment.status !== "Approved") {
      return res.status(403).json({
        message:
          "Pembayaran sedang di proses oleh admin. Silakan tunggu hingga disetujui sebelum mengunggah naskah.",
      });
    }

    // Check if agreement has been uploaded
    const agreement = await Agreement.findOne({ userId: req.user.id });

    if (!agreement) {
      return res.status(403).json({
        message:
          "Anda harus mengupload perjanjian kerja sama terlebih dahulu sebelum mengunggah naskah.",
      });
    }

    // Parse contributors dari JSON string
    let contributors = [];
    if (req.body.contributors) {
      try {
        contributors = JSON.parse(req.body.contributors);
        if (!Array.isArray(contributors)) {
          throw new Error("Bukan array");
        }
      } catch (e) {
        return res.status(400).json({
          message: "Format contributors tidak valid. Harus berupa JSON array.",
        });
      }
    }

    if (!title || !contributors.length) {
      return res.status(400).json({
        message: "Judul dan minimal satu kontributor wajib diisi.",
      });
    }

    // --- 2. Upload File ke Supabase ---
    const uploadFile = async (file, folder) => {
      if (!file) return null;
      try {
        return await uploadToSupabase(file, folder);
      } catch (err) {
        console.error(`Upload gagal untuk folder ${folder}:`, err);
        throw new Error(`Gagal mengupload file ke ${folder}`);
      }
    };

    // Helper: upload multiple files
    const uploadFiles = async (files, folder) => {
      if (!files || !Array.isArray(files)) return [];
      const urls = [];
      for (const file of files) {
        const url = await uploadFile(file, folder);
        if (url) urls.push({ url });
      }
      return urls;
    };

    // --- 3. Upload Semua Jenis File ---
    const manuscriptFiles = await uploadFiles(
      req.files?.manuscripts,
      "manuscripts",
    );
    const coverFrontFiles = await uploadFiles(
      req.files?.coverFront,
      "coverFront",
    );
    const coverBackFiles = await uploadFiles(req.files?.coverBack, "coverBack");
    const plagiarismFiles = await uploadFiles(
      req.files?.plagiarism,
      "plagiarism",
    );
    const attachmentFiles = await uploadFiles(
      req.files?.attachments,
      "attachments",
    );

    // --- 4. Siapkan Data untuk Disimpan ---
    const manuscriptData = {
      title,
      contributors,
      reviewerId: null,
      userId,
      revisionNote: null,
      revisionCount: 0,
      needKdt: needKdt === "true",
      hasIllustration: hasIllustration === "true",

      files: {
        manuscripts: manuscriptFiles,
        coverFront: coverFrontFiles,
        coverBack: coverBackFiles,
        plagiarismReport: plagiarismFiles,
        attachments: attachmentFiles,
      },

      statusStep: 1,
      statusLabel: "Draft",
      status: "Draft",

      aiEditorialRecommendation: {
        status: "process",
      },

      description: synopsis,
      isbn: null,
      publishYear: null,
      isUploadedToPerpusnas: false,
      isPublished: false,
      isbnType,
      hopeIsbnType,
      readerGroup,
      libraryType,
      categoryType,
      pageCount: pageCount ? parseInt(pageCount, 10) : null,
      bookHeightCm: bookHeightCm ? parseFloat(bookHeightCm) : null,
      seriesName: seriesName || null,
      synopsis: synopsis || "",
      dummyBookUrl: dummyBookUrl || null,
    };

    // --- 5. Simpan ke Database ---
    const manuscript = await Manuscript.create(manuscriptData);

    const mainManuscriptFile = req.files?.manuscripts?.[0];

    if (mainManuscriptFile) {
      const templatePath = path.join(
        __dirname,
        "../template/TEMPLATE.docx",
      );

      const templateBuffer = fs.readFileSync(templatePath);

      const manuscriptBuffer = mainManuscriptFile.buffer
        ? mainManuscriptFile.buffer
        : fs.readFileSync(mainManuscriptFile.path);

      Promise.all([
        extractTextFromFile(mainManuscriptFile),
        evaluateTemplateCompatibility({
          templateBuffer,
          manuscriptBuffer,
        }),
      ])
        .then(([text, templateCompatibility]) =>
          generateEditorialRecommendation(text, {
            title,
            isbnType,
            hopeIsbnType,
            readerGroup,
            libraryType,
            categoryType,
            pageCount,
            synopsis,
            templateCompatibility,
          }),
        )
        .then(async (aiResult) => {
          await Manuscript.findByIdAndUpdate(manuscript._id, {
            aiEditorialRecommendation: {
              status: "completed",

              summary: aiResult.summary || "",
              initialQualityNotes: aiResult.initialQualityNotes || "",
              reviewerFocus: aiResult.reviewerFocus || "",
              initialIssues: aiResult.initialIssues || "",

              templateCompatibility: aiResult.templateCompatibility || {
                score: 0,
                label: "0%",
                assessedAspects: "",
                description: "",
                matchedSections: [],
                missingSections: [],
              },

              checklistEvaluation: aiResult.checklistEvaluation || [],

              isbnDetection: aiResult.isbnDetection || {
                found: false,
                numbers: [],
                label: "Tidak ada ISBN terdeteksi",
              },

              fieldAndReviewer: aiResult.fieldAndReviewer || {
                field: "Umum / Multidisiplin",
                reviewer: "Reviewer Akademik Umum",
                expertise: "Evaluasi Naskah Akademik",
                note: "Reviewer bersifat contoh/simulasi.",
              },

              finalRecommendation: aiResult.finalRecommendation || {
                label: "❌ Revisi / Ditolak",
                decision: "Revisi / Ditolak",
                reason: "Evaluasi awal belum memenuhi batas minimal.",
              },

              temporaryRecommendation: aiResult.temporaryRecommendation || "",
              generatedAt: new Date(),
              model: "gemini-2.5-flash",
              error: null,
            },
          });
        })
        .catch(async (err) => {
          console.error("AI Editorial Gemini Error:", err);

          await Manuscript.findByIdAndUpdate(manuscript._id, {
            "aiEditorialRecommendation.status": "failed",
            "aiEditorialRecommendation.error": err.message,
          });
        });
    }

    res.status(201).json({
      message: "Naskah berhasil diunggah.",
      manuscript,
    });
  } catch (error) {
    console.error("Error uploading manuscript:", error);

    // Opsional: Hapus file yang sudah terupload jika gagal simpan ke DB
    // (bisa ditambahkan cleanup logic di sini)

    res.status(500).json({
      message: "Gagal mengunggah naskah. Silakan coba lagi.",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

/**
 * 4. Reupload Naskah Buku
 */
exports.reuploadManuscript = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "File revisi wajib diupload" });
  }

  const fileUrl = await uploadToSupabase(req.file, "manuscripts");

  const manuscript = await Manuscript.findById(req.params.id);

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  manuscript.files.manuscripts.push({ url: fileUrl });
  manuscript.revisionCount += 1;
  manuscript.revisionNote = null;
  manuscript.status = `Reuploaded (${manuscript.revisionCount})`;
  manuscript.statusLabel = "Revisi Dikirim";
  await manuscript.save();

  res.json({
    message: "Revisi berhasil diupload",
    manuscript,
  });
};

/**
 * 5. Get My Manuscripts
 */
exports.getMyManuscripts = async (req, res) => {
  try {
    // 1. Sesuaikan field query: Di model Anda pakai 'userId', bukan 'author'
    const manuscripts = await Manuscript.find({
      userId: req.user.id,
    })
      // 2. Sesuaikan populate: userId merujuk ke pemilik naskah
      .populate("userId", "fullname email")
      // 3. reviewerId merujuk ke User yang ditugaskan sebagai reviewer
      .populate("reviewerId", "fullname email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      message: "Daftar naskah milik anda",
      total: manuscripts.length,
      data: manuscripts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil daftar naskah",
      error: error.message,
    });
  }
};

/**
 * 6. Get Author Profile
 */
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    res.json({
      message: "Profil berhasil diambil",
      data: user,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
/**
 * 7. Get Manuscript Detail
 */
exports.getManuscriptDetail = async (req, res) => {
  try {
    const manuscript = await Manuscript.findById(req.params.id)
      .populate("userId", "fullname email")
      .populate("reviewerId", "fullname email");

    if (!manuscript) {
      return res.status(404).json({ message: "Naskah tidak ditemukan" });
    }

    res.json({
      success: true,
      message: "Detail naskah berhasil diambil",
      data: manuscript,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil detail naskah",
      error: error.message,
    });
  }
};
