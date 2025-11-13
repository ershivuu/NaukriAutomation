import express from 'express';
import { runNaukriAutomation } from '../controllers/scheduleController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// 🔹 Run both automations (resume upload + headline update)
router.post('/run-naukri-automation', protect, runNaukriAutomation);

export default router;
