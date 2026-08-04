const User = require("./../models/user.js");
const bcrypt = require("bcryptjs");
const Manuscript = require("./../models/manuscript.js");
const Payment = require("./../models/payments.js");
const Review = require("./../models/review.js");
const Reviewer = require("./../models/reviewer.js");

exports.createReviewer = async (req, res) => {
  const { fullname,username,phone, email, password } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const reviewer = await User.create({
    fullname,
    username,
    email,
    phone,
    status: "aktif",
    password: hashedPassword,
    role: "reviewer",
  });

  res.status(201).json({
    message: "Reviewer berhasil dibuat",
    reviewer,
  });
};

exports.getAllReviewers = async (req, res) => {
  try {
    const reviewers = await Reviewer.find().populate("userId", "fullname email phone");

    res.status(200).json({
      success: true,
      total: reviewers.length,
      data: reviewers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data reviewer",
      error: error.message,
    });
  }
};

exports.getDetailReviewer = async (req, res) => {
  try {
    const reviewer = await Reviewer.findById(req.params.id)
      .populate("userId", "fullname email phone");

    if (!reviewer) {
      return res.status(404).json({ message: "Reviewer tidak ditemukan" });
    }

    res.status(200).json({
      success: true,
      data: reviewer,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data reviewer",
      error: error.message,
    });
  }
}

/**
 * Admin melihat semua naskah
 */
exports.getAllManuscripts = async (req, res) => {
  const manuscripts = await Manuscript.find().populate(
    "reviewerId",
    "fullname email"
  );

  res.json(manuscripts);
};

/**
 * Admin pengecekan awal naskah
 */
exports.reviewManuscript = async (req, res) => {
  const manuscript = await Manuscript.findByIdAndUpdate(
    req.params.id,
    {
      status: "In Review",
      statusLabel: "Menunggu Review",
    },
    { new: true }
  );

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Naskah berhasil dicek dan masuk tahap review",
    manuscript,
  });
};

/**
 * Admin assign reviewer
 */
exports.assignReviewer = async (req, res) => {
  const { reviewerId, deadlineReview, noteForReviewer } = req.body;
  const manuscriptId = req.params.id;

  const review = await Review.create({
    manuscriptId,
    reviewerId,
    deadlineReview,
    noteForReviewer,
  });

  const manuscript = await Manuscript.findByIdAndUpdate(
    manuscriptId,
    {
      reviewerId,
      status: "In Review",
      statusLabel: "Dikirim ke Reviewer",
    },
    { new: true }
  );

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Reviewer berhasil ditentukan",
    review,
  });
};

exports.getManuscriptAssignments = async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate({
        path: "manuscriptId",
        select: "title contributors status userId",
        populate: {
          path: "userId",
          select: "paymentId fullname phone",
          populate: {
            path: "paymentId",
            select: "accountHolder accountNumber bankName",
          },
        },
      })
      .populate("reviewerId", "fullname email");

    res.status(200).json({
      success: true,
      total: reviews.length,
      data: reviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data penugasan naskah",
      error: error.message,
    });
  }
};

/**
 * Admin send revision to author
 */
exports.sendRevisionToAuthor = async (req, res) => {
  const manuscript = await Manuscript.findByIdAndUpdate(
    req.params.id,
    {
      status: "Returned",
      statusLabel: "Revisi Dikirim ke Penulis",
    },
    { new: true }
  );

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Catatan revisi dikirim ke penulis",
    manuscript,
  });
};

/**
 * Admin upload to Perpusnas
 */
exports.uploadToPerpusnas = async (req, res) => {
  const manuscript = await Manuscript.findById(req.params.id);

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  if (manuscript.status !== "Approved") {
    return res.status(400).json({
      message: "Naskah belum disetujui reviewer",
    });
  }

  manuscript.isUploadedToPerpusnas = true;
  manuscript.status = "Perpusnas";
  manuscript.statusLabel = "Diunggah ke Perpusnas";
  await manuscript.save();

  res.json({
    message: "Naskah ditandai sudah diunggah ke Perpusnas",
    manuscript,
  });
};

/**
 *  Admin publish book
 */
exports.publishBook = async (req, res) => {
  const manuscript = await Manuscript.findById(req.params.id);
  const { isbn } = req.body;

  if (!manuscript) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  // if (!manuscript.isUploadedToPerpusnas) {
  //   return res.status(400).json({
  //     message: "Naskah belum diunggah ke Perpusnas",
  //   });
  // }

  manuscript.isbn = isbn;
  manuscript.publishYear = new Date().getFullYear();
  manuscript.isPublished = true;
  manuscript.status = "Published";
  manuscript.statusLabel = "Terbit & Masuk Katalog";
  await manuscript.save();

  res.json({
    message: "Buku berhasil diterbitkan dan masuk katalog",
    manuscript,
  });
};

exports.getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find().populate("userId", "name email");

    res.status(200).json({
      success: true,
      total: payments.length,
      data: payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data pembayaran",
      error: error.message,
    });
  }
};

exports.getPaymentId = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate("userId", "fullname email")
      .populate("packageId", "title price");
    if (!payment) {
      return res.status(404).json({ message: "Pembayaran tidak ditemukan" });
    }
    res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data pembayaran",
      error: error.message,
    });
  }
};

/**
 * Admin approve payment
 */
exports.verifyPayment = async (req, res) => {
  const payment = await Payment.findByIdAndUpdate(
    req.params.id,
    {
      status: "Approved",
    },
    { new: true }
  );

  if (!payment) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Naskah berhasil disetujui",
    payment,
  });
};

/**
 * Admin reject payment
 */
exports.rejectPayment = async (req, res) => {
  const payment = await Payment.findByIdAndUpdate(
    req.params.id,
    {
      status: "Rejected",
    },
    { new: true }
  );

  if (!payment) {
    return res.status(404).json({ message: "Naskah tidak ditemukan" });
  }

  res.json({
    message: "Naskah berhasil ditolak",
    payment,
  });
};

/**
 * Admin get manuscript detail
 */
exports.getManuscriptDetail = async (req, res) => {
  try {
    const manuscript = await Manuscript.findById(req.params.id).populate(
      "reviewerId",
      "fullname email"
    );

    if (!manuscript) {
      return res.status(404).json({ message: "Naskah tidak ditemukan" });
    }

    res.status(200).json({
      success: true,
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

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find();

    res.status(200).json({
      success: true,
      total: users.length,
      data: users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data users",
      error: error.message,
    });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data user",
      error: error.message,
    });
  }
};

// GET /api/admin/stats
exports.getAdminStats = async (req, res) => {
  try {
    const [totalAuthors, activeManuscripts, confirmedPayments, publishedBooks] =
      await Promise.all([
        // Penulis terdaftar (role: 'penulis')
        User.countDocuments({ role: "penulis" }),

        // Naskah aktif (status ≠ 'Published' dan ≠ 'Rejected')
        Manuscript.countDocuments({
          status: { $nin: ["Published", "Rejected"] },
        }),

        // Pembayaran terkonfirmasi
        Payment.countDocuments({ status: "Approved" }),

        // Buku terbit (status = 'Published')
        Manuscript.countDocuments({ status: "Published" }),
      ]);

    res.json({
      authors: totalAuthors,
      manuscripts: activeManuscripts,
      payments: confirmedPayments,
      published: publishedBooks,
    });
  } catch (err) {
    console.error("Error fetching stats:", err);
    res.status(500).json({ message: "Gagal memuat statistik." });
  }
};
