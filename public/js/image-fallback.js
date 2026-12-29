"use strict";

const fallbackImage = (image) => {
    if (!(image instanceof HTMLImageElement)) return;
    if (!image.matches(".show-img, .listing-card .card-img-top, .admin-listing-cell img")) return;
    if (image.dataset.fallbackApplied === "true") return;

    image.dataset.fallbackApplied = "true";
    image.src = "/Icon/stay-image-fallback.svg";
};

document.addEventListener("error", (event) => fallbackImage(event.target), true);

// A fast failed request can finish before the listener is attached at the end
// of the page. Recover those completed failures as well.
document.querySelectorAll("img").forEach((image) => {
    if (image.complete && image.naturalWidth === 0) fallbackImage(image);
});
