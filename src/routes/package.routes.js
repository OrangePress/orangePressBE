const router = require('express').Router()
const controller = require('./../controllers/package.controller')
const auth = require('./../middlewares/auth.middleware')
const role = require('./../middlewares/role.middleware')

// PUBLIC
router.get('/', controller.getPackages)
router.get('/:id', controller.getPackageById)

// ADMIN ONLY
router.post('/', auth, role('admin'), controller.createPackage)
router.put('/:id', auth, role('admin'), controller.updatePackage)
router.delete('/:id', auth, role('admin'), controller.deletePackage)

module.exports = router
