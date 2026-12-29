"use strict";

const express = require("express");

const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const upload = require("../utils/upload.js");

const {
    validateListing,
    isLoggedIn,
    isOwner,
    handleUploadError,
    cleanupUploadedFile,
    verifyCsrfToken,
    validateListingQuery,
    validateObjectIdParam,
} = require("../middleware.js");

const listingController = require("../controllers/listings.js");

router.get(
    "/filter/:id",
    wrapAsync(listingController.filter)
);

router.get(
    "/filterbtn",
    listingController.filterbtn
);

router.get(
    "/search",
    validateListingQuery,
    wrapAsync(listingController.search)
);

router.post(
    "/:id/favorite",
    isLoggedIn,
    verifyCsrfToken,
    wrapAsync(listingController.addFavorite)
);

router.delete(
    "/:id/favorite",
    isLoggedIn,
    verifyCsrfToken,
    wrapAsync(listingController.removeFavorite)
);

router
    .route("/")
    .get(
        validateListingQuery,
        wrapAsync(listingController.index)
    )
    .post(
        isLoggedIn,
        upload.single("listing[image]"),
        cleanupUploadedFile,
        handleUploadError,
        verifyCsrfToken,
        validateListing,
        wrapAsync(listingController.createListing),
        cleanupUploadedFile
    );

router.get(
    "/new",
    isLoggedIn,
    listingController.renderNewForm
);

router
    .route("/:id")
    .get(
        validateObjectIdParam("id"),
        wrapAsync(listingController.showListing)
    )
    .put(
        isLoggedIn,
        validateObjectIdParam("id"),
        isOwner,
        upload.single("listing[image]"),
        cleanupUploadedFile,
        handleUploadError,
        verifyCsrfToken,
        validateListing,
        wrapAsync(listingController.updateListing),
        cleanupUploadedFile
    )
    .delete(
        isLoggedIn,
        validateObjectIdParam("id"),
        isOwner,
        verifyCsrfToken,
        wrapAsync(listingController.destroyListing)
    );

router.get(
    "/:id/edit",
    isLoggedIn,
    validateObjectIdParam("id"),
    isOwner,
    wrapAsync(listingController.renderEditForm)
);

module.exports = router;
