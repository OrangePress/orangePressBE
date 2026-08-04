const Package = require('./../models/packages.js')

/**
 * CREATE PACKAGE (ADMIN)
 */
exports.createPackage = async (req, res) => {
  const { title, price, description, benefits } = req.body

  const pkg = await Package.create({
    title,
    price,
    description,
    benefits
  })

  res.status(201).json({
    message: 'Paket berhasil dibuat',
    data: pkg
  })
}

/**
 * GET ALL PACKAGES (PUBLIC)
 */
exports.getPackages = async (req, res) => {
  const packages = await Package.find({ isActive: true }).sort({ price: 1 })
  res.json(packages)
}

/**
 * GET PACKAGE BY ID
 */
exports.getPackageById = async (req, res) => {
  const pkg = await Package.findById(req.params.id)
  if (!pkg) {
    return res.status(404).json({ message: 'Paket tidak ditemukan' })
  }
  res.json(pkg)
}

/**
 * UPDATE PACKAGE (ADMIN)
 */
exports.updatePackage = async (req, res) => {
  const pkg = await Package.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  )

  if (!pkg) {
    return res.status(404).json({ message: 'Paket tidak ditemukan' })
  }

  res.json({
    message: 'Paket berhasil diupdate',
    data: pkg
  })
}

/**
 * DELETE PACKAGE (ADMIN) → soft delete
 */
exports.deletePackage = async (req, res) => {
  const pkg = await Package.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  )

  if (!pkg) {
    return res.status(404).json({ message: 'Paket tidak ditemukan' })
  }

  res.json({ message: 'Paket berhasil dinonaktifkan' })
}
