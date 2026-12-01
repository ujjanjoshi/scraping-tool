const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const JSON_PATH = path.join(
    __dirname,
    "sms_records",
    "sms_records.json"
);

async function sendMessages() {
    const clients = JSON.parse(
        fs.readFileSync(JSON_PATH, "utf-8")
    );

    // Open Brave browser
    const browser = await chromium.launchPersistentContext(
        path.join(__dirname, "brave-profile"),
        {
            executablePath:
                "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
            headless: false,
            viewport: null,
        }
    );

    const page = await browser.newPage();

    await page.goto("https://web.whatsapp.com");

    console.log("Waiting for WhatsApp login...");

    await page.locator(
        '[data-testid="chat-list"]'
    ).waitFor({ timeout: 120000 });

    console.log("WhatsApp is ready!");

    for (const client of clients) {
        let phone = String(client.phone).replace(/\D/g, "");

        if (!phone.startsWith("977")) {
            phone = "977" + phone;
        }

        const message = client.message;

        if (!phone || !message) continue;

        console.log(`Preparing message for ${client.name}`);

        await page.goto(
            `https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`
        );

        const messageBox = page.locator(
            '[data-testid="conversation-compose-box-input"]'
        );

        await messageBox.waitFor({
            state: "visible",
            timeout: 30000,
        });

        await messageBox.press("Enter");

        console.log(`Sent to ${client.name}`);

        await page.waitForTimeout(5000);
    }

    console.log("Finished sending messages!");

    await browser.close();
}

sendMessages().catch(console.error);