import puppeteer from 'puppeteer';
import XLSX from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG = {
  category: { name: 'Equipamiento para Cuidado de Las Mascotas', url: 'https://www.proveedores.com/search?s=Equipamiento+para+Cuidado+de+Las+Mascotas&sev_slug=equipamiento-para-cuidado-de-las-mascotas&sev_id=641&geo=&geo_slug=&ae2_id=&pop_id=&sb=1' },
  maxLeads: 10,
  delayBetweenRequests: 600,
  outputDir: path.join(__dirname, '..', 'output')
};

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function scrapeProviderPage(page, url) {
  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(800);

    const data = await page.evaluate(() => {
      const wrap = document.querySelector('div.flex-1');
      if (!wrap) return null;

      const nameEl = wrap.querySelector('h1');
      const name = nameEl ? nameEl.textContent.trim() : '';

      const allLis = wrap.querySelectorAll('li');
      let email = '';
      let whatsapp = '';
      let phoneNumber = '';
      const contacts = [];

      allLis.forEach(li => {
        const text = li.textContent.trim();
        if (text.includes('@') && !email) email = text;
        if (li.classList.contains('cwhats-small')) whatsapp = text;
        if (li.classList.contains('custom-inline-list')) {
          if (!text.includes('@') && !text.includes('https')) {
            contacts.push(text);
            // Extract phone number (first contact that looks like a phone)
            if (!phoneNumber && /[\d\s\+\-\(\)]{9,}/.test(text)) {
              phoneNumber = text;
            }
          }
        }
      });

      // If no phone found in contacts, try to find any phone-like pattern
      if (!phoneNumber && contacts.length > 0) {
        phoneNumber = contacts[0];
      }

      return { name, email, whatsapp, phoneNumber };
    });

    return data;
  } catch (error) {
    return null;
  }
}

async function getProviderLinks(page) {
  return await page.evaluate(() => {
    const links = document.querySelectorAll('a.duration-200');
    return Array.from(links).map(link => link.href).filter(href => href && href.startsWith('http'));
  });
}

async function main() {
  console.log('🚀 Scraping first 10 leads with emails for Equipamiento para Cuidado de Las Mascotas...\n');

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
    });
  } catch (err) {
    console.error('Error launching browser:', err.message);
    process.exit(1);
  }

  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

  const results = [];
  let pageNum = 1;
  let totalProcessed = 0;

  try {
    while (results.length < CONFIG.maxLeads && pageNum <= 10) {
      const searchUrl = `${CONFIG.category.url}&page=${pageNum}`;
      console.log(`📄 Scraping page ${pageNum}...`);
      await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });
      await delay(2000);

      const links = await getProviderLinks(page);
      
      if (links.length === 0) {
        console.log('   ⚠️ No providers found');
        break;
      }
      
      console.log(`   Found ${links.length} providers on this page`);

      for (let i = 0; i < links.length && results.length < CONFIG.maxLeads; i++) {
        const url = links[i];
        totalProcessed++;
        const data = await scrapeProviderPage(page, url);
        
        if (data && data.email) {
          results.push({
            'Company Name': data.name || '',
            'Email': data.email || '',
            'Number': data.phoneNumber || '',
            'WhatsApp': data.whatsapp || '',
            'Company URL': url,
            'Main Category': CONFIG.category.name
          });
          console.log(`   [${results.length}/${CONFIG.maxLeads}] ✓ ${data.name} - ${data.email}`);
        } else if (data) {
          console.log(`   [${totalProcessed}] ⚠️ ${data.name} - No email found`);
        }
        
        await delay(CONFIG.delayBetweenRequests);
      }

      if (results.length >= CONFIG.maxLeads) {
        break;
      }

      pageNum++;
    }

    // Save to Excel
    if (results.length > 0) {
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(results);

      worksheet['!cols'] = [
        { wch: 40 }, // Company Name
        { wch: 35 }, // Email
        { wch: 20 }, // Number
        { wch: 20 }, // WhatsApp
        { wch: 55 }, // Company URL
        { wch: 50 }  // Main Category
      ];

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');
      const outputFile = path.join(CONFIG.outputDir, 'mascotas_first_10_leads.xlsx');
      XLSX.writeFile(workbook, outputFile);
      
      console.log(`\n🎉 SUCCESS! Found ${results.length} leads with emails`);
      console.log(`📊 Saved to: ${outputFile}`);
    } else {
      console.log('\n⚠️ No leads with emails found');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

main();
