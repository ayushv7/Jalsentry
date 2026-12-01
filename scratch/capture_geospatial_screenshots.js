const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUTPUT_DIR = path.resolve(__dirname, 'qa_screenshots');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function capture() {
  console.log('📸 Launching Headless Edge Browser for Geospatial QA Inspection...');

  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,1000'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000 });

  // 1. Command Center Map with Geospatial Layers & Operational Filters
  console.log('Navigating to Command Center...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle2' });
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1200)));

  // Ensure Command Center view
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const cmdBtn = btns.find((b) => b.textContent && b.textContent.includes('Command Center'));
    if (cmdBtn) cmdBtn.click();
  });
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1500)));

  const mapScreenshotPath = path.join(OUTPUT_DIR, '06_geospatial_surveillance_map.png');
  await page.screenshot({ path: mapScreenshotPath, fullPage: false });
  console.log(`Saved: ${mapScreenshotPath}`);

  // 2. Open Source Detail Modal (click "Inspect Record" or click a water source on map)
  console.log('Opening Source Detail Modal for Chaupal Public Standpost...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const inspectBtn = btns.find((b) => b.textContent && b.textContent.includes('Inspect Record'));
    if (inspectBtn) {
      inspectBtn.click();
    } else {
      // Fallback: switch to Asset Inventory tab and click first inspect button
      const assetTab = btns.find((b) => b.textContent && b.textContent.includes('Asset Inventory'));
      if (assetTab) {
        assetTab.click();
        setTimeout(() => {
          const rowBtn = Array.from(document.querySelectorAll('button')).find(
            (b) => b.textContent && b.textContent.includes('Inspect Record')
          );
          if (rowBtn) rowBtn.click();
        }, 500);
      }
    }
  });

  await page.evaluate(() => new Promise((r) => setTimeout(r, 1500)));

  const modalScreenshotPath = path.join(OUTPUT_DIR, '07_source_detail_inspection_modal.png');
  await page.screenshot({ path: modalScreenshotPath, fullPage: false });
  console.log(`Saved: ${modalScreenshotPath}`);

  await browser.close();
  console.log('✨ Geospatial QA Screenshots captured successfully!');
}

capture().catch((err) => {
  console.error('Screenshot error:', err);
  process.exit(1);
});

