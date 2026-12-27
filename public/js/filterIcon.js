/*
 * public/js/filterIcon.js
 * ---------------------------------------------------------------------------
 * PURPOSE:
 *   Opens/closes the mobile "filters" panel (toggled by a filter icon
 *   button) and dims the rest of the page behind it while it's open.
 *   Defines two globals (`filterClick`/`closefilter`) called directly from
 *   `onclick="..."` attributes in the view markup.
 *
 * USED ON: views/listings/index.ejs, views/includes/filterbtn.ejs
 * ---------------------------------------------------------------------------
 */

"use strict";

const page = document.querySelector(".pageblur");

const containerbtn = document.querySelector(".showfilter");

const filterTriggerButtons = document.querySelectorAll(
    '[onclick="filterClick()"]'
);

const closeTriggerButtons = document.querySelectorAll(
    '[onclick="closefilter()"]'
);

let previousFilterFocus = null;

// Called from an inline onclick handler to open the filter panel.
window.filterClick = () => {

    if (!page || !containerbtn) {
        return;
    }

    previousFilterFocus = document.activeElement;
    containerbtn.classList.add("filterbtnClick");
    page.classList.add("containerblur");
    page.inert = true;
    document.body.classList.add("filter-dialog-open");
    containerbtn.setAttribute("role", "dialog");
    containerbtn.setAttribute("aria-label", "Listing filters");
    containerbtn.setAttribute("aria-modal", "true");
    closeTriggerButtons[0]?.focus();

    filterTriggerButtons.forEach((button) => {
        button.setAttribute("aria-expanded", "true");
    });

};

// Called from an inline onclick handler to close the filter panel.
window.closefilter = () => {

    if (!page || !containerbtn) {
        return;
    }

    containerbtn.classList.remove("filterbtnClick");
    page.classList.remove("containerblur");
    page.inert = false;
    document.body.classList.remove("filter-dialog-open");
    previousFilterFocus?.focus();

    filterTriggerButtons.forEach((button) => {
        button.setAttribute("aria-expanded", "false");
    });

};

// Keep close controls accessible and keyboard-friendly where applicable.
closeTriggerButtons.forEach((button) => {
    button.setAttribute("type", "button");
});

document.addEventListener("keydown", (event) => {
    if (!containerbtn?.classList.contains("filterbtnClick")) return;
    if (event.key === "Escape") {
        event.preventDefault();
        window.closefilter();
    }
    if (event.key === "Tab") {
        const controls = [...containerbtn.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
        )].filter(element => element.getClientRects().length && !element.closest('[hidden]'));
        if (!controls.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
});
