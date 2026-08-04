const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

exports.extractTextFromFile = async (file) => {
  if (!file) {
    throw new Error("File naskah tidak ditemukan");
  }

  if (file.mimetype === "application/pdf") {
    const data = await pdfParse(file.buffer);
    return data.text;
  }

  if (
    file.mimetype ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({
      buffer: file.buffer,
    });

    return result.value;
  }

  throw new Error("Format file belum didukung. Gunakan PDF atau DOCX.");
};