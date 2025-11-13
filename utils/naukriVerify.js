import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

puppeteer.use(StealthPlugin());

export const verifyNaukriCredentials = async (email, password) => {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
      ],
      defaultViewport: null,
    });

    const page = await browser.newPage();

    // Go to login page
    await page.goto('https://www.naukri.com/nlogin/login', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    // Wait until username & password fields appear
    await page.waitForSelector('#usernameField', {
      visible: true,
      timeout: 20000,
    });
    await page.waitForSelector('#passwordField', {
      visible: true,
      timeout: 20000,
    });

    // Type slowly
    await page.type('#usernameField', email, { delay: 75 });
    await page.type('#passwordField', password, { delay: 75 });

    // Small delay before clicking
    await new Promise(r => setTimeout(r, 1000));
    await page.click("button[type='submit']");

    // Wait for navigation or error
    await new Promise(r => setTimeout(r, 6000));

    const currentUrl = page.url();

    // Check if redirected to homepage → success
    if (currentUrl.includes('naukri.com/mnjuser/homepage')) {
      await browser.close();
      return true;
    }

    // If error message element found → invalid credentials
    const errorExists =
      (await page.$('.error-msg')) || (await page.$('.server-error'));
    if (errorExists) {
      await browser.close();
      return false;
    }

    await browser.close();
    return false;
  } catch (error) {
    console.error('Naukri verification error:', error.message);
    if (browser) await browser.close();
    return false;
  }
};
