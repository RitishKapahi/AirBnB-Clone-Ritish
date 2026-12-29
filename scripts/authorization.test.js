"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const User = require("../models/user.js");
const middleware = require("../middleware.js");

const ownerId = "64f000000000000000000001";
const otherId = "64f000000000000000000002";
const listingId = "64f000000000000000000003";
const reviewId = "64f000000000000000000004";
const owner = { _id: ownerId, equals: (id) => String(id) === ownerId };
const other = { _id: otherId, equals: (id) => String(id) === otherId };

async function invoke(handler, { id, review, currentUser = other } = {}) {
    const oldListing = Listing.findById;
    const oldReview = Review.findById;
    const oldUser = User.findById;
    Listing.findById = async () => ({ _id: listingId, owner });
    Review.findById = async () => ({ _id: reviewId, author: owner, listing: listingId });
    User.findById = async () => ({ _id: owner });
    const request = { params: { id: id || listingId, reviewId: review || reviewId }, flash() {} };
    let redirected = null;
    let forwarded = null;
    const response = { locals: { currUser: currentUser }, redirect: (url) => { redirected = url; } };
    try {
        await handler(request, response, (err) => { forwarded = err || "next"; });
        return { redirected, forwarded };
    } finally {
        Listing.findById = oldListing;
        Review.findById = oldReview;
        User.findById = oldUser;
    }
}

test("another user cannot edit or delete a listing", async () => {
    const result = await invoke(middleware.isOwner);
    assert.equal(result.redirected, `/listings/${listingId}`);
    assert.equal(result.forwarded, null);
});

test("another user cannot delete a review", async () => {
    const result = await invoke(middleware.isReviewAuthor);
    assert.equal(result.redirected, `/listings/${listingId}`);
    assert.equal(result.forwarded, null);
});

test("another user cannot edit an account", async () => {
    const result = await invoke(middleware.isProfileOwner, { id: ownerId });
    assert.equal(result.redirected, `/listings/${ownerId}`);
    assert.equal(result.forwarded, null);
});

test("listing owner passes ownership check", async () => {
    const result = await invoke(middleware.isOwner, { currentUser: owner });
    assert.equal(result.forwarded, "next");
    assert.equal(result.redirected, null);
});

test("invalid listing identifier is rejected", async () => {
    const result = await invoke(middleware.isOwner, { id: "invalid" });
    assert.equal(result.forwarded?.statusCode, 400);
});

test("listing query rejects unknown Mongo operator parameters", async () => {
    let forwarded;
    middleware.validateListingQuery(
        { query: { page: "1", "$where": "return true" } },
        {},
        (error) => { forwarded = error; }
    );
    assert.equal(forwarded?.statusCode, 400);
});

test("listing query accepts bounded pagination and allowlisted filters", async () => {
    let forwarded;
    middleware.validateListingQuery(
        { query: { page: "2", propertyType: "House", wifi: "on" } },
        {},
        (error) => { forwarded = error || "next"; }
    );
    assert.equal(forwarded, "next");
});
