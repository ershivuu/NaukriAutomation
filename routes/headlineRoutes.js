import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import {
  addHeadlines,
  saveHeadlineToDB,
  updateHeadlineInDB,
  deleteHeadlineFromDB,
  getAllHeadlines,
} from '../controllers/headlineController.js';
const router = express.Router();

// ✅ Add or update resume headline on Naukri
router.post('/add-headline', protect, addHeadlines);

router.post('/save-headline', protect, saveHeadlineToDB);
router.put('/update-headline/:index', protect, updateHeadlineInDB);
router.delete('/delete-headline/:index', protect, deleteHeadlineFromDB);
router.get('/get-all-headline', protect, getAllHeadlines);
export default router;
