const router = require('express').Router()
const auth = require('../middlewares/auth.middleware')
const role = require('../middlewares/role.middleware')
const upload = require('../middlewares/upload.middleware')
const controller = require('../controllers/author.controller')
const { extractTextFromFile } = require("../services/extractTextService");


const {
  generateEditorialRecommendation,
} = require("../services/geminiEditorialService");

router.post(
  '/payment',
  auth,
  role('penulis'),
  upload.single('file'),
  controller.createPayment
)

router.post(
  '/agreement/:paymentId',
  auth,
  role('penulis'),
  upload.single('file'),
  controller.uploadAgreement
)

router.post(
  '/manuscript',
  auth,
  role('penulis'),
  upload.fields([
    { name: 'manuscripts'},
    { name: 'coverFront'},
    { name: 'coverBack'},
    { name: 'plagiarism'},
    { name: 'attachments'},

  ]),
  controller.uploadManuscript
)

router.post(
  '/manuscripts/:id/reupload',
  auth,
  role('penulis'),
  upload.single('file'),
  controller.reuploadManuscript
)

router.get(
  '/manuscripts/my',
  auth,
  role('penulis'),
  controller.getMyManuscripts
)

router.get(
  '/manuscripts/:id',
  auth,
  role('penulis'),
  controller.getManuscriptDetail
)

router.get(
  '/me',
  auth,
  role('penulis'),
  controller.getProfile
)

module.exports = router
