const express = require("express");
const router = express.Router();
const reviewerController = require("../controllers/reviewer.controller");
const auth = require("../middlewares/auth.middleware");
const role = require("../middlewares/role.middleware");
const adminController = require("../controllers/admin.controller");
const upload = require("../middlewares/upload.middleware");

router.get(
  "/manuscripts",
  auth,
  role("reviewer"),
  reviewerController.getAssignedManuscripts,
);

router.get(
  "/manuscripts/:id",
  auth,
  role("reviewer"),
  reviewerController.getAssignedManuscriptDetail,
);

router.get(
  "/review",
  auth,
  role("reviewer"),
  reviewerController.getReviewReviewer,
);

router.post(
  "/manuscripts/:id/approve",
  auth,
  role("reviewer"),
  reviewerController.approveManuscript,
);

router.post(
  "/manuscripts/:id/reject",
  auth,
  role("reviewer"),
  reviewerController.rejectManuscript,
);

router.post(
  "/manuscripts/:id/revision",
  auth,
  role("reviewer"),
  upload.single("file"),
  reviewerController.revisionManuscript,
);

router.get(
  "/detail/manuscripts/:id",
  auth,
  role("reviewer"),
  adminController.getManuscriptDetail,
);

router.post(
  "/create/profile",
  auth,
  role("reviewer"),
  reviewerController.createDataReviwer,
);

router.get("/me", auth, role("reviewer"), reviewerController.getDataReviewer);

router.get(
  "/stats",
  auth,
  role("reviewer"),
  reviewerController.getReviewerStats,
);

module.exports = router;
