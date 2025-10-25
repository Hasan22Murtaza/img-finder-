const puppeteer = require('puppeteer');

class PropertyScraper {
    constructor() {
        this.browser = null;
        this.page = null;
    }

    async initialize() {
        console.log('Initializing Puppeteer browser...');
        this.browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu'
            ]
        });
        this.page = await this.browser.newPage();
        
        await this.page.setViewport({ width: 1920, height: 1080 });
        
        await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    }

    async scrapeProperty(url) {
        try {
            console.log(`Scraping images from: ${url}`);
            
            await this.page.goto(url, { 
                waitUntil: 'networkidle2',
                timeout: 30000 
            });

            await this.page.waitForTimeout(2000);
            const propertyData = await this.page.evaluate(() => {
                const data = {
                    url: window.location.href,
                    images: [],
                    timestamp: new Date().toISOString()
                };

                const imageSelectors = [
                    'img[data-testid*="image"]',
                    '.property-image img',
                    '.listing-image img',
                    '.gallery img',
                    '.carousel img',
                    '.slider img',
                    '[class*="image"] img',
                    '[class*="photo"] img',
                    '[class*="gallery"] img'
                ];

                const imageUrls = new Set();
                
                for (const selector of imageSelectors) {
                    const images = document.querySelectorAll(selector);
                    images.forEach(img => {
                        if (img.src && img.src.startsWith('http')) {
                            imageUrls.add(img.src);
                        }
                        if (img.dataset.src && img.dataset.src.startsWith('http')) {
                            imageUrls.add(img.dataset.src);
                        }
                    });
                }

                data.images = Array.from(imageUrls);
                return data;
            });

            return propertyData;

        } catch (error) {
            console.error('Error scraping images:', error.message);
            throw error;
        }
    }


    async close() {
        if (this.browser) {
            await this.browser.close();
            console.log('Browser closed');
        }
    }
}

async function main() {
    const scraper = new PropertyScraper();
    
    try {
        const readline = require('readline');
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        const url = await new Promise((resolve) => {
            rl.question('Enter the URL to extract images from: ', (answer) => {
                rl.close();
                resolve(answer.trim());
            });
        });

        if (!url) {
            console.log('No URL provided. Exiting...');
            return;
        }

        try {
            new URL(url);
        } catch (error) {
            console.log('Invalid URL format. Please enter a valid URL.');
            return;
        }

        console.log('\n' + '='.repeat(60));
        console.log('IMAGE SCRAPER - Starting Extraction');
        console.log('='.repeat(60));

        await scraper.initialize();

        const propertyData = await scraper.scrapeProperty(url);

        console.log('\nEXTRACTION RESULTS:');
        console.log('-'.repeat(40));
        console.log(`Images found: ${propertyData.images.length}`);
        
        console.log('\nSCRAPING COMPLETED SUCCESSFULLY!');
        
        if (propertyData.images.length > 0) {
            console.log('\nIMAGES FOUND:');
            propertyData.images.forEach((img, index) => {
                console.log(`${index + 1}. ${img}`);
            });
        }

    } catch (error) {
        console.error('Fatal error:', error.message);
    } finally {
        await scraper.close();
    }
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = PropertyScraper;
