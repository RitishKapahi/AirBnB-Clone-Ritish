"use strict";

require("dotenv").config();
const mongoose = require("mongoose");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
require("../models/user.js");
require("../models/rateLimitBucket.js");

async function ensureIndexes() {
    if (!process.env.ATLASDB_URL) throw new Error("ATLASDB_URL is required.");
    await mongoose.connect(process.env.ATLASDB_URL);
    try {
        for (const model of [Listing, Review, mongoose.model("User"), mongoose.model("RateLimitBucket")]) {
            await model.createIndexes();
            console.log(`Indexes ensured for ${model.modelName}`);
        }
    } finally {
        await mongoose.disconnect();
    }
}

ensureIndexes().catch((error) => {
    console.error(`Index setup failed: ${error.message}`);
    process.exitCode = 1;
});
