/* Local, read-only layout checks using an installed Chrome or Edge browser.
 * Run with CHROME_PATH pointing to the browser executable if needed.
 * Fixtures stay in memory and no database connection is made.
 */
"use strict";

const express = require("express");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn } = require("child_process");
const root = path.resolve(__dirname, "..");
const candidates = [process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium"];
const browserPath = candidates.find(candidate => candidate && fs.existsSync(candidate));
if (!browserPath) throw new Error("Set CHROME_PATH to an installed Chrome or Edge executable.");

const app = express();
app.engine("ejs", require("ejs-mate"));
app.set("view engine", "ejs");
app.set("views", path.join(root, "views"));
app.use(express.static(path.join(root, "public")));
const { ObjectId } = require("mongoose").Types;
const user = { _id: new ObjectId("6aca5272f6fbbeb87d045cb4"), username: "demo", fName: "Demo", lName: "Host", email: "demo@example.test" };
const reviewComments = [
    "Great location for our plans. The home had the essentials we needed and the host was easy to reach.",
    "The host shared excellent local recommendations. We would happily consider this stay again. The trip was lovely.",
    "A lovely base for exploring. Check-in was simple, communication was quick, and the space was comfortable.",
    "A memorable few days with beautiful surroundings. The listing details matched what we found on arrival.",
];
const reviews = reviewComments.map((comment, index) => ({
    _id: new ObjectId(`6aca5272f6fbbeb87d045cb${index}`),
    rating: index + 2,
    comment,
    author: { _id: new ObjectId(`6aca5272f6fbbeb87d045cc${index}`), username: `reviewer_${index}` },
}));
const listing = { _id: "6aca5272f6fbbeb87d045cb5", title: "Mountain View Cabin", description: "A quiet cabin with a view of the mountains.", location: "Manali", country: "India", price: 1800, category: ["Cabins"], image: { url: "/Icon/listing-img-pre.png" }, owner: user, reviews, geometry: { coordinates: [0, 0] }, amenities: [], accessibilityFeatures: [], hostLanguages: [] };
const listings = Array.from({ length: 8 }, (_, i) => ({ ...listing, _id: (0x6aca5272f6fbbeb87d045cb5n + BigInt(i)).toString(16), title: `Mountain View Cabin ${i + 1}` }));
const locals = { csrfToken: "fixture", currUser: user, user, isAdmin: true, success: [], error: [], showNavbarSearch: false, filters: {}, favoriteIds: [], mapToken: "", listing, allListing: listings, allReview: [], listings, search: "", pagination: { firstItem: 1, lastItem: 8, totalCount: 24, totalPages: 3, page: 1, pageNumbers: [1, 2, 3], basePath: "/listings", queryString: "" } };
const pages = [
    ["browse", "listings/index", true], ["detail", "listings/show", false],
    ["create", "listings/new", false], ["edit", "listings/edit", false],
    ["admin", "admin-listings", false], ["signup", "users/signup", false],
    ["login", "users/login", false], ["profile", "profiles/profile", false],
    ["account", "users/update", false], ["error", "listings/error", false]
];
const pagesToCheck = process.env.UI_ONLY_DETAIL === "1" ? pages.filter(([name]) => name === "detail") : pages;
const widthsToCheck = process.env.UI_ONLY_DETAIL === "1" ? [375, 768, 1280, 1920] : [375, 768, 1280, 1920];
for (const [name, view, showNavbarSearch] of pagesToCheck) {
    app.get(`/check/${name}`, (req, res) => res.render(view, { ...locals, showNavbarSearch, message: "Example error" }));
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function main() {
    const server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "nivasya-layout-"));
    const browser = spawn(browserPath, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"]);
    let socket;
    try {
        const endpoint = await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Browser startup timed out")), 15000);
            let output = "";
            browser.stderr.on("data", chunk => {
                output += chunk;
                const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
                if (match) { clearTimeout(timer); resolve(match[1]); }
            });
            browser.once("error", reject);
        });
        const origin = new URL(endpoint);
        const target = await fetch(`http://${origin.host}/json/new?about:blank`, { method: "PUT" }).then(r => r.json());
        socket = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
        let id = 0;
        const pending = new Map();
        socket.onmessage = event => {
            const message = JSON.parse(event.data);
            if (message.id && pending.has(message.id)) {
                const { resolve, reject } = pending.get(message.id);
                pending.delete(message.id);
                message.error ? reject(new Error(message.error.message)) : resolve(message.result);
            }
        };
        const send = (method, params = {}) => new Promise((resolve, reject) => {
            const requestId = ++id;
            pending.set(requestId, { resolve, reject });
            socket.send(JSON.stringify({ id: requestId, method, params }));
        });
        await send("Page.enable");
        await send("Network.enable");
        // Third-party maps, fonts and analytics are unnecessary for layout checks.
        await send("Network.setBlockedURLs", { urls: ["*://api.mapbox.com/*", "*://fonts.googleapis.com/*", "*://fonts.gstatic.com/*"] });
        let failures = 0;
        for (const width of widthsToCheck) {
            await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
            for (const [name] of pagesToCheck) {
                const response = await fetch(`http://127.0.0.1:${server.address().port}/check/${name}`);
                if (!response.ok) { console.log(`${width} ${name}: HTTP ${response.status}`); failures++; continue; }
                await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/check/${name}` });
                let result;
                for (let attempt = 0; attempt < 40; attempt++) {
                    await delay(250);
                    const evaluated = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
                        if (document.readyState !== 'complete' || !location.pathname.endsWith('/${name}')) return null;
                        const box = selector => { const e = document.querySelector(selector); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(e).display }; };
                        const reviewCards = [...document.querySelectorAll('.review-main .review-lg')].map(e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
                        return { overflow: document.documentElement.scrollWidth > innerWidth + 2, header: box('#nav-main'), headerSpace: box('.nav-box'), rail: box('.category-rail'), grid: box('.listing-grid'), card: box('.listing-grid .card-img'), pagination: box('.listing-pagination .listing-page-control'), detail: box('.show-card'), detailBody: box('.show-card .card-body'), detailPadding: document.querySelector('.show-card .card-body') ? parseFloat(getComputedStyle(document.querySelector('.show-card .card-body')).paddingTop) : null, reviewDisplay: getComputedStyle(document.querySelector('.review-main')).display, reviewCards, admin: box('.admin-table'), action: box('td.admin-actions'), bootstrap: !!getComputedStyle(document.documentElement).getPropertyValue('--bs-body-font-family') };
                    })()` });
                    result = evaluated.result?.value;
                    if (result) break;
                }
                if (!result) { console.log(`${width} ${name}: load timed out`); failures++; continue; }
                const bad = result.overflow || !result.bootstrap ||
                    (result.header?.h > result.headerSpace?.h + 2) ||
                    (name === "browse" && (!result.grid || !result.card || !result.pagination || result.card.w <= 0 || Math.abs(result.card.w / result.card.h - 20 / 19) > .03)) ||
                    (name === "detail" && (!result.detail || result.detailPadding < 12 || result.reviewDisplay !== "flex" || result.reviewCards.length !== 4 || result.reviewCards.some(card => card.w <= 0) || [...new Set(result.reviewCards.map(card => card.y))].some(y => { const row = result.reviewCards.filter(card => card.y === y); return row.length > 1 && new Set(row.map(card => card.h)).size !== 1; }))) ||
                    (name === "admin" && (!result.action || (width >= 768 && result.action.display !== "table-cell")));
                if (bad) failures++;
                if (name === "browse") {
                    const interaction = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
                        const rail = document.querySelector('#filters');
                        const right = document.querySelector('.right_img_button');
                        const trigger = [...document.querySelectorAll('.filterIcon')].find(e => e.getClientRects().length);
                        const panel = document.querySelector('.showfilter');
                        if (!rail || !right || !trigger || !panel) return false;
                        const before = rail.scrollLeft;
                        right.click();
                        trigger.click();
                        const opened = panel.classList.contains('filterbtnClick') && document.querySelector('.pageblur').inert;
                        document.querySelector('.showfilter .close').click();
                        return opened && !panel.classList.contains('filterbtnClick') && !document.querySelector('.pageblur').inert && before === 0;
                    })()` });
                    if (!interaction.result?.value) { console.log(`${width} browse interaction: FAIL`); failures++; }
                }
                if (process.env.UI_SCREENSHOTS === "1" && width === 1280 && ["browse", "detail", "admin", "account", "profile", "create"].includes(name)) {
                    const screenshot = await send("Page.captureScreenshot", { format: "png" });
                    fs.writeFileSync(path.join(os.tmpdir(), `nivasya-${name}-check.png`), Buffer.from(screenshot.data, "base64"));
                }
                console.log(`${width} ${name}: ${bad ? "FAIL" : "OK"} ${JSON.stringify(result)}`);
            }
        }
        if (failures) process.exitCode = 1;
    } finally {
        if (socket) socket.close();
        browser.kill();
        server.close();
        // Chrome may still hold its temporary profile open on Windows.
    }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
