const cron = require('node-cron');

// const { scrapeTeams } = require('./scrape-teams.js');

const { scrapeSwimmers } = require('./scrape-swimmers.js');
const {
    login,
    getExpiredClients,
    saveExpiredClients,
} = require("./login2.js");

const { clickButton } = require('./click-button.js');
const {scrapeTeams} = require("./scrape-all-teams.js");
const fs = require('fs');
const path = require('path');

let isRunning = false;




async function runswimScraper() {
    let browser;

    try {
        const { launch } = await import('cloakbrowser');
        const countriesPath = path.join(__dirname, 'countries.json');

        const countries = JSON.parse(
            fs.readFileSync(countriesPath, 'utf-8')
        );

        browser = await launch({
            headless: false,
        });

        // Create only one page
        const page = await browser.newPage();

        // for (let i = 0; i < countries.length; i++) {
        //     const country = countries[i].country_code;

        //     if (!country) continue;

        //     console.log(`\nScraping swimmers for: ${country}`);

        //     await scrapeSwimmers(country, page);

        //     // Wait 30 seconds before next country
        //     if (i < countries.length - 1) {
        //         console.log('Waiting 30 seconds before next country...');

        //         await new Promise(resolve =>
        //             setTimeout(resolve, 30000)
        //         );
        //     }
        // }
// await scrapeTeams("usa",page);
        // console.log('\nAll countries scraping completed!');
             const loggedIn = await login(page);

        if (!loggedIn) {
            throw new Error("Login failed");
        }

        const clients = await getExpiredClients(page);

        await saveExpiredClients(clients);


    } catch (error) {
        console.error('Scraper error:', error.message);
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

runswimScraper();
// async function runScrapers() {


//     try {
//         console.log('Starting SwimCloud scraping job:', new Date());
//         console.log('team scrapper');

//         console.log('Starting country scraper'); 
//         // await clickButton(); 
//         // console.log('Country scraping completed.'); 
//         // console.log('Starting team scraper...');
//         // await scrapeTeams();
//         // console.log('Team scraping completed.');

//         // console.log('Starting swimmer scraper...');
//         // await runswimScraper();
//         console.log('Swimmer scraping completed.');

//         console.log('All scraping jobs completed:', new Date());
//     } catch (error) {
//         console.error('Scraping job failed:', error);
//     } finally {
//         isRunning = false;
//     }
// }

// setInterval(async () => {
//   if (isRunning) return;

//   isRunning = true;
//   try {
//     await runScrapers();
//   } finally {
//     isRunning = false;
//   }
// }, 1000);
    

console.log('SwimCloud cron job registered.');

// Uncomment to run immediately on startup.
// runScrapers();
