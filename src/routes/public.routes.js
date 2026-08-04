const express = require('express')
const router = express.Router()

const catalogController = require('../controllers/public.controller.js')

router.get('/catalog', catalogController.getPublishedCatalog)

module.exports = router
