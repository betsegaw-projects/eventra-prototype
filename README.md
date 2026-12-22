# Eventra clickable prototype

Zero-dependency HTML/CSS/JS prototype of the MVP in `../docs/SRS.md`. **All data is fictional; nothing is saved to a server or sent anywhere.** Every page carries a "Prototype" banner and `noindex`. Do not publish it publicly without approval.

## Run
```
cd prototype && python3 -m http.server 8099      # then open http://127.0.0.1:8099/
```
It also opens from `file://` (classic scripts, no modules); one page per app is load-tested that way.

| Entry | What |
|---|---|
| `index.html` | Hub with a suggested walkthrough |
| `customer/index.html` | Customer app (mobile first): sign-in, vendors, quotes, bookings, record payment, event workspace, guests, check-in. `customer/rsvp.html` is the public RSVP page |
| `vendor/index.html` | Vendor portal: requests, quotation editor, availability, services, earnings, reviews, profile |
| `admin/index.html` | Back office: dashboard, operations board, vendors (approval), bookings, calendar, customers, finance (reconciliation, commissions), reports, content, settings, staff and roles, audit log |
| `styleguide.html` | Tokens and components |

State switches: customer app has a sliders button (network, data state, language, calendar). Elsewhere use `?state=loading|error|empty`, `?role=analyst|finance|...` (admin), `?lang=am|xx`, `?net=offline|slow`.

## Spec decisions the prototype deliberately shows
- No "Pay now". Customers **record** payments made to the vendor (D-03). Eventra holds no funds.
- Vendor phone hidden until the booking is confirmed (BR-04).
- Staff "acting as vendor" requires a reason, shows a banner, and is audit-logged.
- Ethiopian and Gregorian dates both shown; the picker syncs both; `shared/calendar.js` matches ICU for every day 1900-2100.
- Amharic strings are **drafts for layout only** and need native review. `?lang=xx` is a +40% pseudo-locale.

## How *Practical UI* was applied (rule -> where)
| Rule | Where |
|---|---|
| One brand colour + 5 HSB variations, brand on interactive elements only | `shared/tokens.css` (hue 252); links, buttons, selected states |
| WCAG AA contrast; border/controls >= 3:1 | table below |
| Colour never alone: status = icon + text | `EV.badge`, banners, deltas, calendar tags |
| System colours for error/warning/success | tokens, `.banner`, `.badge-*` |
| 8pt spacing set (8/16/24/32/48/80) | `--s-*` |
| 1.2 type scale, line heights divisible by 4, regular + bold, one family | `--fs-*`, `--lh-*` |
| 40-80 char measure, left-aligned | `.long-text` (68ch) |
| 3 button weights, one primary per view, left-aligned | `.btn-primary/secondary/tertiary`, `.btn-row` |
| 48px targets, >= 8px gaps; dense tables 44px | `--target`, `--target-dense` |
| 5 interaction states | hover/active/focus/disabled in `base.css` |
| Avoid disabled buttons; explain instead | vendor approve uses `aria-disabled` + visible reason |
| Labels above, hints above, never placeholder-as-label, optional marked | `.field` pattern everywhere |
| Validate on submit, error summary with links, errors above field with icon | `EV.validate` |
| Radio over dropdown; steppers for numbers | `.choice-card`, `.stepper` |
| Friction for destructive actions | `EV.confirm` (safe option focused) |
| Progressive disclosure, sentence case, plain language | onboarding steps, tabs, copy |
| Unbreakable layout, smallest screen first | 320px reflow test, pseudo-locale |
Charts follow the dataviz skill: thin marks, ranked bars (no donuts), ordinal ramp for the funnel (`validate_palette.js --ordinal` PASS), categorical palette validated (no FAIL; contrast WARN handled by labels + table view), table view on every chart, crosshair tooltips with keyboard arrows, one filter row above charts, no dual axis.

### Contrast (computed, WCAG 2.1)
text-strong on fill 15.1:1 · text-weak on fill 6.0:1 · brand on fill 6.5:1 · white on brand 7.1:1 · stroke-strong on fill 3.9:1 · error 5.1 · warning 5.0 · success 6.6 (all on fill).

## Verification (what was actually run)
```
cd tests && npm install
node calendar.test.mjs            # 73,414 days vs ICU, 0 mismatches
node routes.mjs customer|admin|vendor   # every route x 3 viewports (360/768/1280): axe wcag2a/aa/21aa/22aa + best-practice, console, overflow
node e2e.mjs                      # 48 behavioural checks
node shot.mjs <page> <name> --axe # screenshots
```
Executed result: calendar 0 mismatches; 249 page-views (customer 111, admin 96, vendor 42), 0 axe violations, 0 console errors, 0 overflow; 60/60 e2e (validation incl. radio groups, privacy rule, no Pay-now, no tel: links, permission-denied, act-as, CSV formula guard, dialog focus, keyboard focus rings, 320px reflow, file:// load, slow-4G load 126 KB). Screenshots were reviewed by eye at 390 and 1280 px, plus a blur (squint) test.

## Notes on the tests
- The keyboard check "first Tab stop is the skip link" failed at first because the app moves focus to the page heading on navigation. It was replaced by a DOM-order check (skip link is first focusable). Consequence: after a page loads the skip link is reached with Shift+Tab, not Tab.
- The permission-denied test originally used the `content` role on Finance, which legitimately has `report.view`; it now uses `analyst` on Settings.
- Fictional phones are `+251 000 000 0NN` (not a valid mobile prefix) and never rendered as `tel:` links.

## NOT verified
Screen reader (NVDA/VoiceOver/TalkBack) · Safari/iOS/Firefox · real low-end Android · Amharic copy quality · real photography (sample stock photos for 5 of 8 categories, none Ethiopian-specific; catering, photo and beauty still SVG) · usability with real users · data is synthetic so no performance-at-scale claim. axe finds only a subset of WCAG issues.

## Photos

Vendor cards and the vendor page use stock photos from Pexels for venues, decoration, cakes, cars and music (`shared/img/`, 2 sizes each as WebP, 1 MB in all, lazy-loaded below the fold). Credits, licence and the changes made are in `shared/img/CREDITS.md` and on the app's Privacy page. Photos are decorative (`alt=""`) because the card already names the vendor; the vendor page keeps the "Sample image (fictional vendor)" tag. If a file fails to load, the SVG placeholder shows instead. Selection rules: no identifiable faces, no readable brands or number plates.
