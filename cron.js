const {
    login,
    getExpiredClients,
    saveExpiredClients,
} = require("./login2.js");

async function runswimScraper() {
    let browser;

    try {
        const { launch } = await import('cloakbrowser');
        browser = await launch({
            headless: false,
        });
        const page = await browser.newPage();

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
