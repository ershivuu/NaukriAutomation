import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import CryptoJS from 'crypto-js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import User from '../models/User.js';

puppeteer.use(StealthPlugin());

const resumeDir = path.join(process.cwd(), 'uploads/resumes');

// ✅ Ensure directory exists
if (!fs.existsSync(resumeDir)) {
  fs.mkdirSync(resumeDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resumeDir);
  },
  filename: (req, file, cb) => {
    const userId = req.user._id;
    const ext = path.extname(file.originalname).toLowerCase();

    // 🗑️ Delete existing resume for this user
    const existingFiles = fs.readdirSync(resumeDir);
    existingFiles.forEach(f => {
      if (f.startsWith(`resume_${userId}`)) {
        fs.unlinkSync(path.join(resumeDir, f));
      }
    });

    const fileName = `resume_${userId}${ext}`;
    cb(null, fileName);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
    }
    cb(null, true);
  },
}).single('resume');

export const uploadResumeToServer = async (req, res) => {
  try {
    upload(req, res, async err => {
      if (err) return res.status(400).json({ message: err.message });
      if (!req.file)
        return res.status(400).json({ message: 'No file uploaded' });

      const foundUser = await User.findById(req.user._id);
      if (!foundUser)
        return res.status(404).json({ message: 'User not found' });

      // ✅ Save absolute file path for Puppeteer
      const filePath = path.resolve(req.file.path);
      foundUser.resumePath = filePath;
      await foundUser.save();

      console.log('✅ Resume uploaded & saved:', filePath);
      res.status(200).json({
        message: '✅ Resume uploaded & replaced successfully!',
        filePath,
      });
    });
  } catch (error) {
    console.error('❌ Upload error:', error.message);
    res.status(500).json({ message: '❌ Failed to upload resume' });
  }
};

/* ========================================================================== */
/* 🌐 3️⃣ Upload Resume to Naukri Profile (automation) */
/* ========================================================================== */
export const uploadResumeToNaukri = async (req, res) => {
  let browser;
  try {
    const foundUser = await User.findById(req.user._id);
    if (!foundUser) return res.status(404).json({ message: 'User not found' });

    if (!foundUser.resumePath)
      return res.status(400).json({
        message: 'No resume found on server. Please upload first.',
      });

    const decryptedPassword = CryptoJS.AES.decrypt(
      foundUser.password,
      process.env.SECRET_KEY,
    ).toString(CryptoJS.enc.Utf8);

    console.log('🧠 Decrypted credentials ready.');
    console.log('🌐 Launching browser for resume upload...');

    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
      ],
      defaultViewport: { width: 1366, height: 768 },
    });

    const page = await browser.newPage();

    // ✅ Login
    await page.goto('https://www.naukri.com/nlogin/login', {
      waitUntil: 'networkidle2',
      timeout: 90000,
    });

    await page.type('#usernameField', foundUser.email, { delay: 70 });
    await page.type('#passwordField', decryptedPassword, { delay: 70 });
    await Promise.all([
      page.click("button[type='submit']"),
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
    ]);

    console.log('✅ Logged into Naukri. Navigating to profile...');
    await page.goto('https://www.naukri.com/mnjuser/profile', {
      waitUntil: 'networkidle2',
    });

    // ✅ Upload new resume file
    await page.waitForSelector('#lazyAttachCV', { timeout: 40000 });
    const input = await page.$('input[type="file"]#attachCV');

    if (!input) throw new Error('File input not found on Naukri page.');

    await input.uploadFile(path.resolve(foundUser.resumePath));
    console.log('📤 Resume upload initiated...');
    await new Promise(r => setTimeout(r, 8000));

    console.log('✅ Resume uploaded successfully to Naukri!');
    await browser.close();

    res.status(200).json({
      message: '✅ Resume uploaded successfully to Naukri!',
    });
  } catch (error) {
    console.error('❌ Resume Upload Error:', error.message);
    if (browser) await browser.close();
    res.status(500).json({
      message: '❌ Failed to upload resume on Naukri',
      error: error.message,
    });
  }
};
