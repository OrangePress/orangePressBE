const mongoose = require("mongoose");

// Skema untuk kontributor (penulis, ilustrator, dll)
const contributorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: [
      "Penulis",
      "Komikus",
      "Penerjemah",
      "Ilustrator",
      "Editor",
      "Muraja'ah",
      "Reviewer",
      "Fotografer",
    ],
    required: true,
  },
});

// Skema file (sudah ada, kita pakai ulang)
const fileSchema = new mongoose.Schema(
  {
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const manuscriptSchema = new mongoose.Schema(
  {
    // Informasi dasar
    title: {
      type: String,
      required: true,
    },

    // Daftar kontributor (bisa banyak)
    contributors: [contributorSchema], // 👈 Diperbarui: array of contributors

    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    revisionNote: {
      type: String,
      default: null,
    },

    revisionCount: {
      type: Number,
      default: 0,
    },

    // Opsi KDT
    needKdt: {
      type: Boolean,
      default: false,
    },

    // Opsi ilustrasi
    hasIllustration: {
      type: Boolean,
      default: false,
    },

    // File upload
    files: {
      manuscripts: [fileSchema],
      coverFront: [fileSchema],
      coverBack: [fileSchema],
      plagiarismReport: [fileSchema], // tambahkan untuk hasil cek plagiasi
      attachments: [fileSchema], // tambahkan untuk file attachment lain
    },

    // Status proses
    statusStep: {
      type: Number,
      default: 1,
    },
    statusLabel: {
      type: String,
      default: "Draft",
    },
    status: {
      type: String,
      default: "Draft",
    },

    description: {
      type: String,
      default: "",
    },

    // Informasi ISBN & publikasi
    isbn: {
      type: String,
      default: null,
    },

    publishYear: {
      type: Number,
      default: null,
    },

    isUploadedToPerpusnas: {
      type: Boolean,
      default: false,
    },

    isPublished: {
      type: Boolean,
      default: false,
    },

    // 🔥 Field baru sesuai kebutuhan form

    // Media Terbitan ISBN
    isbnType: {
      type: String,
      enum: [
        "Cetak",
        "Digital (PDF)",
        "Digital (EPUB)",
        "Audio Book",
        "Audio Visual",
      ],
      default: null,
    },

    // Jenis Permohonan ISBN
    hopeIsbnType: {
      type: String,
      enum: ["Lepas", "Jilid"],
      default: null,
    },

    // Kelompok Pembaca
    readerGroup: {
      type: String,
      enum: ["Anak", "Dewasa", "Semua Umur"],
      default: null,
    },

    // Jenis Pustaka
    libraryType: {
      type: String,
      enum: ["Fiksi", "Nonfiksi"],
      default: null,
    },

    // Kategori Jenis Pustaka
    categoryType: {
      type: String,
      enum: ["Terjemahan", "Non Terjemahan"],
      default: null,
    },

    // Jumlah halaman & tinggi buku
    pageCount: {
      type: Number,
      default: null,
    },
    bookHeightCm: {
      type: Number,
      default: null,
    },

    // Seri buku
    seriesName: {
      type: String,
      default: null,
    },

    // Deskripsi/Abstrak/Sinopsis
    synopsis: {
      type: String,
      default: "",
    },

    // Dummy buku (untuk preview)
    dummyBookUrl: {
      type: String,
      default: null,
    },

    revisionFileUrl: {
      type: String,
      default: null,
    },

    aiEditorialRecommendation: {
      status: {
        type: String,
        enum: ["process", "completed", "failed"],
        default: "process",
      },

      summary: {
        type: String,
        default: "",
      },

      initialQualityNotes: {
        type: String,
        default: "",
      },

      reviewerFocus: {
        type: String,
        default: "",
      },

      initialIssues: {
        type: String,
        default: "",
      },

      temporaryRecommendation: {
        type: String,
        default: "",
      },

      // Output Kesesuaian Template
      templateCompatibility: {
        score: {
          type: Number,
          default: 0,
        },
        label: {
          type: String,
          default: "0%",
        },
        assessedAspects: {
          type: String,
          default: "",
        },
        description: {
          type: String,
          default: "",
        },
        matchedSections: {
          type: [String],
          default: [],
        },
        missingSections: {
          type: [String],
          default: [],
        },
        formattingInstruction: {
          type: mongoose.Schema.Types.Mixed,
          default: {},
        },
      },

      // Checklist Evaluasi AI Co-Reviewer
      checklistEvaluation: {
        type: [
          {
            category: {
              type: String,
              default: "",
            },
            items: [
              {
                item: {
                  type: String,
                  default: "",
                },
                status: {
                  type: String,
                  enum: ["pass", "partial", "fail", "unknown"],
                  default: "unknown",
                },
                reason: {
                  type: String,
                  default: "",
                },
              },
            ],
          },
        ],
        default: [],
      },

      // Deteksi ISBN
      isbnDetection: {
        found: {
          type: Boolean,
          default: false,
        },
        numbers: {
          type: [String],
          default: [],
        },
        label: {
          type: String,
          default: "Tidak ada ISBN terdeteksi",
        },
      },

      // Bidang Ilmu & Reviewer Simulasi
      fieldAndReviewer: {
        field: {
          type: String,
          default: "",
        },
        reviewer: {
          type: String,
          default: "",
        },
        expertise: {
          type: String,
          default: "",
        },
        note: {
          type: String,
          default: "Reviewer bersifat contoh/simulasi.",
        },
      },

      // Rekomendasi Keputusan Akhir
      finalRecommendation: {
        label: {
          type: String,
          default: "",
        },
        decision: {
          type: String,
          default: "",
        },
        reason: {
          type: String,
          default: "",
        },
      },

      error: {
        type: String,
        default: null,
      },

      generatedAt: {
        type: Date,
        default: null,
      },

      model: {
        type: String,
        default: null,
      },
    },

    // Timestamp
  },
  { timestamps: true },
);

module.exports = mongoose.model("Manuscript", manuscriptSchema);
