import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import CryptoJS from 'crypto-js';
import User from '../models/User.js';

puppeteer.use(StealthPlugin());

export const addHeadlines = async (req, res) => {
  let browser;
  try {
    const user = req.user;

    // ✅ Fetch user from DB
    const foundUser = await User.findById(user._id);
    if (!foundUser) return res.status(404).json({ message: 'User not found' });

    // ✅ Check for available headlines
    if (!foundUser.headlines || foundUser.headlines.length === 0) {
      return res.status(400).json({
        message:
          'No headlines found in your account. Please add at least one headline first.',
      });
    }

    // ✅ Pick a random headline
    const headline =
      foundUser.headlines[
        Math.floor(Math.random() * foundUser.headlines.length)
      ];

    // ✅ Decrypt password
    const decryptedPassword = CryptoJS.AES.decrypt(
      foundUser.password,
      process.env.SECRET_KEY,
    ).toString(CryptoJS.enc.Utf8);

    console.log('🧠 Decrypted credentials ready.');
    console.log('🌐 Launching browser...');

    // ✅ Launch Puppeteer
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

    // ✅ Login to Naukri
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

    console.log('✅ Logged into Naukri successfully.');

    // ✅ Navigate to Profile
    await page.goto('https://www.naukri.com/mnjuser/profile', {
      waitUntil: 'networkidle2',
    });

    // ✅ Wait for resume headline edit button
    await page.waitForSelector('#lazyResumeHead', { visible: true });
    await page.click('#lazyResumeHead .edit');
    await page.waitForSelector('#resumeHeadlineTxt', { visible: true });

    // ✅ Clear old text and type new headline
    await page.click('#resumeHeadlineTxt', { clickCount: 3 });
    await page.keyboard.press('Backspace');
    await page.type('#resumeHeadlineTxt', headline, { delay: 50 });

    // ✅ Save headline
    await page.waitForSelector("button.btn-dark-ot[type='submit']", {
      visible: true,
    });
    await page.click("button.btn-dark-ot[type='submit']");
    await new Promise(r => setTimeout(r, 5000));

    console.log('✅ Headline updated successfully!');
    await browser.close();

    res.status(200).json({
      message: '✅ Headline updated successfully on Naukri!',
      usedHeadline: headline,
    });
  } catch (error) {
    console.error('❌ Add Headline Error:', error.message);
    if (browser) await browser.close();
    res.status(500).json({
      message: '❌ Failed to update headline on Naukri',
      error: error.message,
    });
  }
};

export const saveHeadlineToDB = async (req, res) => {
  try {
    const { headline } = req.body;
    const user = req.user;

    if (!headline)
      return res.status(400).json({ message: 'Headline is required' });

    const foundUser = await User.findById(user._id);
    if (!foundUser) return res.status(404).json({ message: 'User not found' });

    // ✅ Push headline (one by one)
    foundUser.headlines.push(headline);
    await foundUser.save();

    res.status(200).json({
      message: '✅ Headline saved successfully!',
      totalHeadlines: foundUser.headlines.length,
      headlines: foundUser.headlines,
    });
  } catch (error) {
    console.error('❌ Save Headline Error:', error.message);
    res.status(500).json({
      message: '❌ Failed to save headline',
      error: error.message,
    });
  }
};

export const updateHeadlineInDB = async (req, res) => {
  try {
    const { index } = req.params; // 🔹 Get index from URL
    const { newHeadline } = req.body;
    const user = req.user;

    if (!newHeadline)
      return res.status(400).json({ message: 'New headline is required' });

    const foundUser = await User.findById(user._id);
    if (!foundUser) return res.status(404).json({ message: 'User not found' });

    // ✅ Convert index to number
    const idx = parseInt(index, 10);

    // ✅ Validate index range
    if (isNaN(idx) || idx < 0 || idx >= foundUser.headlines.length) {
      return res.status(400).json({ message: 'Invalid headline index' });
    }

    // ✅ Update headline by index
    const oldHeadline = foundUser.headlines[idx];
    foundUser.headlines[idx] = newHeadline;
    await foundUser.save();

    res.status(200).json({
      message: `✅ Headline updated successfully at index ${idx}!`,
      oldHeadline,
      newHeadline,
      headlines: foundUser.headlines,
    });
  } catch (error) {
    console.error('❌ Update Headline Error:', error.message);
    res.status(500).json({
      message: '❌ Failed to update headline',
      error: error.message,
    });
  }
};

export const deleteHeadlineFromDB = async (req, res) => {
  try {
    const { index } = req.params; // 🔹 Get index from URL
    const user = req.user;

    const foundUser = await User.findById(user._id);
    if (!foundUser) return res.status(404).json({ message: 'User not found' });

    // ✅ Convert index to number
    const idx = parseInt(index, 10);

    // ✅ Validate index range
    if (isNaN(idx) || idx < 0 || idx >= foundUser.headlines.length) {
      return res.status(400).json({ message: 'Invalid headline index' });
    }

    // ✅ Remove headline by index
    const removedHeadline = foundUser.headlines.splice(idx, 1);
    await foundUser.save();

    res.status(200).json({
      message: `✅ Headline deleted successfully at index ${idx}!`,
      removedHeadline: removedHeadline[0],
      totalHeadlines: foundUser.headlines.length,
      headlines: foundUser.headlines,
    });
  } catch (error) {
    console.error('❌ Delete Headline Error:', error.message);
    res.status(500).json({
      message: '❌ Failed to delete headline',
      error: error.message,
    });
  }
};

export const getAllHeadlines = async (req, res) => {
  try {
    const user = req.user;
    const foundUser = await User.findById(user._id);
    if (!foundUser) return res.status(404).json({ message: 'User not found' });

    res.status(200).json({
      totalHeadlines: foundUser.headlines.length,
      headlines: foundUser.headlines,
    });
  } catch (error) {
    console.error('❌ Fetch Headline Error:', error.message);
    res.status(500).json({
      message: '❌ Failed to fetch headlines',
      error: error.message,
    });
  }
};
