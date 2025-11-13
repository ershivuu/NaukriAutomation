import express from 'express';
import {
  uploadResumeToServer,
  uploadResumeToNaukri,
} from '../controllers/naukriController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// ✅ Upload resume to local server (old file will be replaced automatically)
router.post('/upload-resume-local', protect, uploadResumeToServer);

// ✅ Upload stored resume to Naukri profile
router.post('/upload-resume-naukri', protect, uploadResumeToNaukri);


export default router;
