"use strict";

const mongoose = require("mongoose");
const Joi = require("joi");

const Listing = require("../models/listing.js");
const ExpressError = require("../utils/ExpressError.js");

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports.index = async (req, res) => {
    const { error } = Joi.object({
        q: Joi.string().trim().max(100),
        page: Joi.number().integer().min(1).max(100000),
    }).unknown(false).validate(req.query);
    if (error) throw new ExpressError(400, "Invalid admin listing search parameters.");

    const search = typeof req.query.q === "string"
        ? req.query.q.trim().slice(0, 100)
        : "";

    const filter = search
        ? {
            $or: [
                { title: new RegExp(escapeRegex(search), "i") },
                { location: new RegExp(escapeRegex(search), "i") },
                { country: new RegExp(escapeRegex(search), "i") },
            ],
        }
        : {};

    const pageSize = 25;
    const requestedPage = typeof req.query.page === "string" && /^\d+$/.test(req.query.page)
        ? Number(req.query.page)
        : 1;
    const totalCount = await Listing.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const page = Math.max(1, Math.min(requestedPage, totalPages));
    const listings = await Listing.find(filter)
        .populate("owner", "fName lName username email")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean();

    res.render("admin-listings.ejs", { listings, search, pagination: { page, totalPages, totalCount } });
};

module.exports.renderEditForm = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new ExpressError(400, "Listing not found.");
    }

    const listing = await Listing.findById(req.params.id);

    if (!listing) {
        throw new ExpressError(404, "Listing not found.");
    }

    res.render("listings/edit.ejs", {
        listing,
        adminContext: true,
    });
};
