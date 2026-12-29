"use strict";

const { rateLimit } = require("express-rate-limit");
const MongoRateLimitStore = require("./mongoRateLimitStore.js");

module.exports = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new MongoRateLimitStore(),
    message: "Too many attempts. Please try again later.",
});
