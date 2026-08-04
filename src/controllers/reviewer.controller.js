const Manuscript = require("../models/manuscript.js");
const Review = require("../models/review.js");
const Reviewer = require("../models/reviewer.js");
const uploadToSupabase = require("../utils/uploadToSupabase");

exports.getAssignedManuscripts = async (req, res) => {
  const reviews = await Review.find({
    reviewerId: req.user.id,
  }).populate("manuscriptId");

  res.json(reviews.map((review) => review.manuscriptId));
};

exports.getAssignedManuscriptDetail = async (req, res) => {
  try {
    const review = await Review.findOne({
      reviewerId: req.user.id,
      manuscriptId: req.params.id,
    }).populate("manuscriptId");

    if (!review) {
      return res.status(404).json({ message: "Naskah tidak ditemukan" });
    }

    res.json(review.manuscriptId);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Terjadi kesalahan server", error: err.message });
  }
};

exports.approveManuscript = async (req, res) => {
  const manuscript = await Manuscript.findByIdAndUpdate(
    req.params.id,
    {
      status: "Approved",
      statusLabel: "Disetujui",
    },
    { new: true },
  );

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Naskah disetujui",
    manuscript,
  });
};

exports.rejectManuscript = async (req, res) => {
  const manuscript = await Manuscript.findByIdAndUpdate(
    req.params.id,
    {
      status: "Rejected",
      statusLabel: "Ditolak",
    },
    { new: true },
  );

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Naskah ditolak",
    manuscript,
  });
};

exports.revisionManuscript = async (req, res) => {
  const { revisionNote } = req.body;

  // 1. Validasi catatan wajib diisi
  if (!revisionNote) {
    return res.status(400).json({ message: "Catatan revisi wajib diisi" });
  }

  let fileUrl = null;

  // 2. Logika Upload File Opsional
  // Hanya jalankan jika req.file dikirim dari client
  if (req.file) {
    try {
      fileUrl = await uploadToSupabase(req.file, "manuscripts");
    } catch (error) {
      console.error("Upload failed:", error);
      return res
        .status(500)
        .json({ message: "Gagal mengupload file pendukung revisi" });
    }
  }


  // 3. Update data naskah
  const manuscript = await Manuscript.findByIdAndUpdate(
    req.params.id,
    {
      status: "Revision",
      statusLabel: "Perlu Revisi",
      revisionNote,
      revisionFileUrl: fileUrl,
    },
    { new: true },
  );

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Naskah dikembalikan dengan catatan revisi",
    manuscript,
  });
};

exports.createDataReviwer = async (req, res) => {
  try {
    const {
      institution,
      specialization,
      bankName,
      accountNumber,
      accountHolder,
      topicInterests,
      biografi,
    } = req.body;

    const existingReviewer = await Reviewer.findOne({ userId: req.user.id });
    if (existingReviewer) {
      return res.status(400).json({ message: "Data reviewer sudah ada" });
    }
    const dataReviewer = {
      userId: req.user.id,
      institution,
      specialization,
      bankName,
      accountNumber,
      accountHolder,
      topicInterests,
      biografi,
    };
    const reviewer = await Reviewer.create(dataReviewer);

    res.status(201).json({
      message: "Data reviewer berhasil dibuat",
      reviewer,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Terjadi kesalahan server", error: error.message });
  }
};

exports.getDataReviewer = async (req, res) => {
  try {
    const reviewer = await Reviewer.findOne({ userId: req.user.id }).populate(
      "userId",
      "fullname email phone",
    );
    if (!reviewer) {
      return res.status(404).json({ message: "Data belum dibuat" });
    }
    res.json(reviewer);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Terjadi kesalahan server", error: error.message });
  }
};

exports.getReviewerStats = async (req, res) => {
  try {
    const reviewerId = req.user.id;

    // Ambil semua manuscriptId yang ditugaskan ke reviewer ini
    const reviewRecords = await Review.find({ reviewerId }).select(
      "manuscriptId",
    );
    const manuscriptIds = reviewRecords.map((r) => r.manuscriptId);

    if (manuscriptIds.length === 0) {
      return res.json({
        totalAssigned: 0,
        pendingOrRevised: 0,
        withFinalDecision: 0,
      });
    }

    // Ambil semua naskah yang terkait dengan tugas reviewer ini
    const manuscripts = await Manuscript.find(
      { _id: { $in: manuscriptIds } },
      "status",
    );

    // 1. Total naskah yang ditugaskan
    const totalAssigned = manuscriptIds.length;

    // 2. Naskah dengan status "baru", "sedang direview", atau "dikembalikan"
    //    → artinya: status TIDAK termasuk: "Approved", "Published", "Rejected"
    const nonFinalStatuses = ["Approved", "Published", "Rejected"];
    const pendingOrRevised = manuscripts.filter(
      (m) => !nonFinalStatuses.includes(m.status),
    ).length;

    // 3. Naskah dengan keputusan final reviewer → status = "Approved"
    const withFinalDecision = manuscripts.filter(
      (m) => m.status === "Approved",
    ).length;

    res.json({
      totalAssigned,
      pendingOrRevised,
      withFinalDecision,
    });
  } catch (err) {
    console.error("Error fetching reviewer stats:", err);
    res.status(500).json({ message: "Gagal memuat statistik." });
  }
};

exports.getReviewReviewer = async (req, res) => {
  try {
    const reviews = await Review.find({ reviewerId: req.user.id }).populate(
      "manuscriptId",
    );

    res.json(reviews);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Terjadi kesalahan server", error: error.message });
  }
};
