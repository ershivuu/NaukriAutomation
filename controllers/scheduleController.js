import { uploadResumeToNaukri } from '../controllers/naukriController.js';
import { addHeadlines } from '../controllers/headlineController.js';

export const runNaukriAutomation = async (req, res) => {
  try {
    console.log(
      '⚙️ Starting combined automation (Resume Upload + Headline Update)...',
    );

    // Step 1️⃣ Upload resume to Naukri
    console.log('📄 Step 1: Uploading resume to Naukri...');
    await new Promise((resolve, reject) => {
      // Call uploadResumeToNaukri manually as it expects (req, res)
      const mockRes = {
        status: code => ({
          json: data => {
            if (code === 200) resolve(data);
            else reject(data);
          },
        }),
      };
      uploadResumeToNaukri(req, mockRes);
    });

    // Step 2️⃣ Add headline
    console.log('🧠 Step 2: Updating headline on Naukri...');
    await new Promise((resolve, reject) => {
      const mockRes = {
        status: code => ({
          json: data => {
            if (code === 200) resolve(data);
            else reject(data);
          },
        }),
      };
      addHeadlines(req, mockRes);
    });

    console.log('✅ Combined task completed successfully!');
    res.status(200).json({
      message: '✅ Both tasks executed successfully!',
    });
  } catch (error) {
    console.error('❌ Combined Automation Error:', error.message);
    res.status(500).json({
      message: '❌ Failed to complete combined automation',
      error: error.message,
    });
  }
};
