const fs = require("fs");
const path = require("path");

const USERNAME = "your username";
const PASSWORD = "your password";

const CLIENT_URL =
    "https://gym.hamrofitness.com/gym-admin/sms/customers";

async function login(page) {
    console.log("Opening login page...");

    await page.goto("https://gym.hamrofitness.com/login", {
        waitUntil: "domcontentloaded",
    });

    // Check login session
    if (page.url().includes("/login")) {
        await page.locator("#username").fill(USERNAME);
        await page.locator("#password").fill(PASSWORD);

        await page.locator('button[type="submit"]').click();

        await page.waitForURL(
            (url) => !url.pathname.includes("/login"),
            { timeout: 60000 }
        ).catch(() => {});

        if (page.url().includes("/login")) {
            console.log("Login failed. Check credentials.");
            return false;
        }

        console.log("Login successful!");
    } else {
        console.log("Already logged in.");
    }

    // Navigate to Customers
    console.log("Opening Customers section...");

    await page.goto(CLIENT_URL, {
        waitUntil: "domcontentloaded",
    });

    await page.waitForSelector("tbody tr.hf-row", {
        timeout: 30000,
    });

    console.log("Customers section opened!");

    return true;
}



async function getExpiredClients(page) {
    console.log("Scraping all SMS records...");

    const allRecords = [];
    const seenRecords = new Set();

    let currentPage = 1;

    while (true) {
        console.log(`Scraping page ${currentPage}...`);

        // Extract records from current page
        const records = await page.evaluate(() => {
            const rows = document.querySelectorAll("tbody tr");

            return Array.from(rows).map((row) => {
                const cells = Array.from(row.querySelectorAll("td"));

                // Find name
                const nameElement = row.querySelector(
                    "span.font-semibold"
                );

              const name = cells[2]?.innerText.trim() || "";

                // Find phone cell using delivery details button
                const phoneCell = cells.find((cell) =>
                    cell.querySelector(
                        'button[aria-label="Delivery details"]'
                    )
                );

                let phone = "";

                if (phoneCell) {
                    const clone = phoneCell.cloneNode(true);

                    clone.querySelectorAll("button").forEach((btn) => {
                        btn.remove();
                    });

                    phone = clone.innerText.trim().replace(/\s+/g, "");
                }

                // Extract delivery ID
                const deliveryButton = phoneCell?.querySelector(
                    'button[aria-label="Delivery details"]'
                );

                const deliveryId =
                    deliveryButton
                        ?.getAttribute("@click")
                        ?.match(/id:\s*(\d+)/)?.[1] || "";

                // Find SMS message
                const messageCell = cells.find((cell) => {
                    const text = cell.innerText.trim();
                    return /^Hi\s/i.test(text);
                });

                const message = messageCell?.innerText
                    .trim()
                    .replace(/\s+/g, " ") || "";

                if (!name && !phone && !message) return null;

                return {
                    name,
                    phone,
                    message,
                    deliveryId,
                };
            }).filter(Boolean);
        });

        // Avoid duplicate records
        for (const record of records) {
            const key = record.deliveryId ||
                `${record.name}-${record.phone}-${record.message}`;

            if (!seenRecords.has(key)) {
                seenRecords.add(key);
                allRecords.push(record);
            }
        }

        console.log(`Page ${currentPage}: ${records.length} records`);

        // Locate Next button
        const nextButton = page.locator(
            'nav[aria-label="Pages"] button[aria-label="Next"]'
        );

        // Stop when Next is disabled
        if (
            await nextButton.count() === 0 ||
            await nextButton.isDisabled()
        ) {
            break;
        }

        // Capture current page content before navigating
        const previousContent = await page
            .locator("tbody tr")
            .first()
            .innerText()
            .catch(() => "");

        // Go to next page
        await nextButton.click();

        // Wait until the table changes
        await page.waitForFunction(
            (previous) => {
                const firstRow = document.querySelector("tbody tr");
                return firstRow && firstRow.innerText !== previous;
            },
            previousContent,
            { timeout: 15000 }
        );

        currentPage++;
    }

    console.log("--------------------------------");
    console.log(`Total pages scraped: ${currentPage}`);
    console.log(`Total SMS records: ${allRecords.length}`);
    console.log("--------------------------------");

    return allRecords;
}


// Save SMS records
async function saveExpiredClients(clients) {
    const outputDir = path.join(__dirname, "sms_records");

    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    // JSON
    fs.writeFileSync(
        path.join(outputDir, "sms_records.json"),
        JSON.stringify(clients, null, 2)
    );

    // CSV
    const headers = [
        "Name",
        "Phone",
        "Date",
        "SMS Type",
        "Message",
        "Delivery Status",
        "Delivery ID",
    ];

    const csvRows = clients.map((client) =>
        [
            client.name,
            client.phone,
            client.date,
            client.smsType,
            client.message,
            client.deliveryStatus,
            client.deliveryId,
        ]
            .map((value) =>
                `"${String(value || "").replace(/"/g, '""')}"`
            )
            .join(",")
    );

    fs.writeFileSync(
        path.join(outputDir, "sms_records.csv"),
        [headers.join(","), ...csvRows].join("\n")
    );

    console.log("SMS records saved successfully!");
}



// Save SMS records
async function saveExpiredClients(clients) {
    const outputDir = path.join(__dirname, "sms_records");

    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    // Save JSON
    fs.writeFileSync(
        path.join(outputDir, "sms_records.json"),
        JSON.stringify(clients, null, 2)
    );

    // CSV headers
    const headers = [
        "Name",
        "Phone",
        "Message",
        "Delivery ID",
    ];

    const csvRows = clients.map((client) =>
        [
            client.name,
            client.phone,
            client.message,
            client.deliveryId,
        ]
            .map((value) =>
                `"${String(value || "").replace(/"/g, '""')}"`
            )
            .join(",")
    );

    const csvContent = [
        headers.join(","),
        ...csvRows,
    ].join("\n");

    fs.writeFileSync(
        path.join(outputDir, "sms_records.csv"),
        csvContent
    );

    console.log("SMS records saved successfully!");
}

module.exports = {
    login,
    getExpiredClients,
    saveExpiredClients,
};