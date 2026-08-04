const Manuscript = require("./../models/manuscript.js");

exports.getPublishedCatalog = async (req, res) => {
  try {
    const catalogs = await Manuscript.find({
      status: "Published",
      isPublished: true,
    })
      .populate("userId", "fullname")
      .select(
        "title userId synopsis description publishYear isbn files createdAt"
      )
      .sort({ createdAt: -1 });
    const formattedData = catalogs.map((item) => {
      const doc = item.toObject();
      return {
        ...doc,
        author: doc.userId?.fullname || "Anonim",
      };
    });

    res.json({
      success: true,
      message: "Daftar katalog buku yang telah terbit",
      total: catalogs.length,
      data: formattedData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil katalog",
      error: error.message,
    });
  }
};
