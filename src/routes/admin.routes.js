const express = require('express')
const router = express.Router()
const auth = require('../middlewares/auth.middleware')
const role = require('../middlewares/role.middleware')
const adminController = require('../controllers/admin.controller')

router.post(
  '/reviewer',
  auth,
  role('admin'),
  adminController.createReviewer
)

router.get(
  '/reviewer',
  auth,
  role('admin'),
  adminController.getAllReviewers
)

router.get(
  '/reviewer/:id',
  auth,
  role('admin'),
  adminController.getDetailReviewer
)


router.get(
  '/manuscripts',
  auth,
  role('admin'),
  adminController.getAllManuscripts
)

router.post(
  '/manuscripts/:id/review',
  auth,
  role('admin'),
  adminController.reviewManuscript
)

router.post(
  '/manuscripts/:id/assign-reviewer',
  auth,
  role('admin'),
  adminController.assignReviewer
)

router.get(
  '/manuscripts/review',
  auth,
  role('admin'),
  adminController.getManuscriptAssignments
)

router.post(
  '/manuscripts/:id/send-revision',
  auth,
  role('admin'),
  adminController.sendRevisionToAuthor
)

router.post(
  '/manuscripts/:id/upload-perpusnas',
  auth,
  role('admin'),
  adminController.uploadToPerpusnas
)

router.post(
  '/manuscripts/:id/publish',
  auth,
  role('admin'),
  adminController.publishBook
)

router.get(
  '/payments',
  auth,
  role('admin'),
  adminController.getAllPayments
)

router.get(
  '/payment/:id',
  auth,
  role('admin'),
  adminController.getPaymentId
)

router.post(
  '/payments/:id/verify',
  auth,
  role('admin'),
  adminController.verifyPayment
)

router.post(
  '/payments/:id/reject',
  auth,
  role('admin'),
  adminController.rejectPayment
)

router.get(
  '/detail/manuscripts/:id',
  auth,
  role('admin'),
  adminController.getManuscriptDetail
)

router.get(
  '/user',
  auth,
  role('admin'),
  adminController.getAllUsers
)

router.get(
  '/user/:id',
  auth,
  role('admin'),
  adminController.getUserById
)

router.get(
  '/statistics',
  auth,
  role('admin'),
  adminController.getAdminStats
)


module.exports = router
