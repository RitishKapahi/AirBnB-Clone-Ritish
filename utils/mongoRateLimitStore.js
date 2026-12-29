"use strict";

const { EventEmitter } = require("events");
const crypto = require("crypto");
const RateLimitBucket = require("../models/rateLimitBucket.js");

class MongoRateLimitStore extends EventEmitter {
    storageKey(key) {
        return crypto.createHash("sha256").update(String(key)).digest("hex");
    }

    init(options) {
        this.windowMs = options.windowMs;
    }

    async increment(key) {
        key = this.storageKey(key);
        const now = Date.now();
        const startMs = Math.floor(now / this.windowMs) * this.windowMs;
        const start = new Date(startMs);
        const resetTime = new Date(startMs + this.windowMs);
        const filter = { key, windowStart: start };
        const update = {
            $inc: { hits: 1 },
            $setOnInsert: { expiresAt: new Date(resetTime.getTime() + 60000) },
        };
        let record;
        try {
            record = await RateLimitBucket.findOneAndUpdate(
                filter, update,
                { upsert: true, new: true, setDefaultsOnInsert: false }
            ).lean();
        } catch (error) {
            if (error.code !== 11000) throw error;
            record = await RateLimitBucket.findOneAndUpdate(
                filter, { $inc: { hits: 1 } }, { new: true }
            ).lean();
        }
        return { totalHits: record.hits, resetTime };
    }

    async decrement(key) {
        key = this.storageKey(key);
        const start = new Date(Math.floor(Date.now() / this.windowMs) * this.windowMs);
        await RateLimitBucket.updateOne({ key, windowStart: start }, { $inc: { hits: -1 } });
        await RateLimitBucket.deleteOne({ key, windowStart: start, hits: { $lte: 0 } });
    }

    async resetKey(key) {
        await RateLimitBucket.deleteMany({ key: this.storageKey(key) });
    }

    async shutdown() {}
}

module.exports = MongoRateLimitStore;
