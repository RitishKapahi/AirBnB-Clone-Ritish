# Changelog

## Unreleased

### Listing detail polish
- Replaced the review grid sizing attempt with row-stretching flex layout and
  cleared the legacy max-height cap that was keeping cards uneven.
- Replaced map zoom icons with reliable, accessible plus and minus buttons.

### Icon loading
- Allowed the Font Awesome stylesheet host in the Content Security Policy so
  search, favorites, category arrows, and other interface icons render again.

### Listing detail
- Removed the project GitHub callout from the listing map.
- Reworked the listing detail layout with a balanced photo and information
  panel, clearer review spacing, responsive map controls, and a local artwork
  fallback when a listing photo host fails.

### Live compatibility
- Updated the Content Security Policy to allow seeded Unsplash listing photos
  and the existing inline filter and image-preview event handlers.

### Reliability and operations
- Added process liveness and MongoDB readiness endpoints, request IDs, Helmet
  security headers, and graceful local shutdown.
- Added bounded admin listing pagination and capped profile activity queries.
- Added listing and review query indexes.
- Added MongoDB-backed shared authentication rate limiting and an index
  provisioning command for production deployments.
- Wrapped account database cleanup in a MongoDB transaction.
- Added allowlisted query validation and page bounds for listing/admin views.
- Added pagination and administrator query validation to the admin workspace.
- Added authorization and query validation regression coverage in CI.
- Made review create/delete updates transactional and restricted review field
  assignment to validated fields.
- Added authorization regression tests to the CI workflow.
- Documented environment setup, deployment, backups, logs, and recovery.

### Interface
- Introduced shared Nivasya theme and responsive layout styles across the marketplace.
- Refined listing cards, detail pages, category controls, footer and pagination presentation.
- Reworked profile activity cards and review presentation with consistent spacing and actions.
- Aligned the listing creation guide with the form and added an account summary to settings.

### Usability
- Improved filter dialog keyboard navigation, focus restoration and background interaction handling.

### Project
- Updated package and README branding to Nivasya.
- Added browser-based responsive layout checks.
