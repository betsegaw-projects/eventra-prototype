# Eventra prototype walkthrough

**For:** product owners, designers, testers and anyone presenting the prototype.
**Time:** about 20 minutes for the full tour; each part stands alone.
**What you will do:** follow one wedding from first sign-in to a recorded deposit (customer app), answer a request as a vendor, then run the marketplace from the back office.

> **All data is fictional.** Names, places and businesses are invented. Phone numbers look like `+251 000 000 0NN` and cannot be dialled. Nothing is saved to a server or sent anywhere. Amharic text is a draft and needs a native speaker's review before real use.

---

## 0. Before you start

### Open it

| Way | How |
|---|---|
| Locally | `python3 -m http.server 8099`, then open `http://127.0.0.1:8099/`. Opening `index.html` as a file also works. |
| Hosted copy | `https://betsegaw-projects.github.io/eventra-prototype/` when it is published. It can be behind this repo, so check the commit date if a screen differs from this guide. |

The start page links to the three apps. Every page shows a dark banner, "Prototype. Fictional data. Nothing is saved or sent.", with two buttons: **All prototypes** (back to the start page) and **Reset demo** (clears the demo state kept in your browser).

![Start page with three cards: Customer app, Vendor portal and Back office](walkthrough/img/00-hub.webp)

### Controls worth knowing

| Control | Where | Effect |
|---|---|---|
| Sliders button (top right) | Customer app | Switch network (online/offline), data state (normal, loading, empty, error) and language |
| `?state=loading`, `?state=error`, `?state=empty` | Add to any page address | Shows that state, so you can review it without breaking anything |
| `?role=analyst` (or `operations`, `finance`, `concierge`, `content`, `support`, `super_admin`) | Back office address, or the “Demo: view as” list | Shows the back office as that role |
| Reset demo | Banner | Returns everything to the seed data |

### Two things that surprise people

1. **The three apps do not share data.** A quote you accept in the customer app does not appear in the vendor portal or back office. Each app keeps its own demo state in your browser. Real integration is part of the build, not the prototype.
2. **Eventra never holds money.** There is no “Pay now” button anywhere. Customers pay the vendor directly (for example by Telebirr) and then *record* the payment. This is a deliberate decision in the spec (D-03).

---

## 1. Customer app (phone-sized)

Open the customer app. It is designed for a phone; on a desktop, narrow the browser window to about 390 px wide to see it as intended.

### 1.1 Sign in

1. The first screen asks for a language: English, or Amharic (draft). Choose **Continue**.
2. Enter a phone number. Try **Continue** with the field empty first.

   ![Language choice screen](walkthrough/img/01-onboarding-language.webp) ![Phone number screen](walkthrough/img/02-phone.webp)

   An error summary appears at the top: “Fix 1 problem to continue”, with the link “Enter phone number”. Choosing the link moves focus to the field. This is the validation pattern used in every form: errors on submit, a summary first, then a message beside each field.

   ![Error summary on the phone screen](walkthrough/img/03-phone-error.webp)

3. Enter any valid-looking number, for example `0911000000`. No SMS is sent.
4. Enter the code **123456**. A wrong code is rejected. The privacy notice checkbox must be ticked before you can continue; try without it once.

   ![Code and consent screen](walkthrough/img/04-code-consent.webp)

**What to notice:** the consent step is a real requirement, not decoration (spec FR-AUTH). The 48 px tap targets and the one-column layout are chosen for low-end phones.

### Starting point: who Abel is and where his event comes from

Abel Tadesse is a fictional private customer, one half of a couple planning their own wedding. He is not a planning company. (Planners who manage many clients' events are outside the MVP.)

In real use the story before step 1.2 is: Abel signs up, opens **My events** and creates his wedding plan. In the demo that creating step is skipped. The event “Abel and Meron’s wedding” (17 Apr 2027, 320 guests, Bole) is already in the demo data, together with its tasks, budget, guests and a quote that is waiting. Signing in with any number always signs you in as Abel.

**Optional: see the creating step.** Open **My events**, then **New event** (the button under the event card). Fill in the event name, the date, guests, area and budget, then choose **Create my plan**. Leaving the name or date empty shows the error summary. **Save as draft** skips validation.

**Limit:** the form is a screen to look at, not a working feature. **Create my plan** shows “Plan created” and opens the existing Abel and Meron event, not a new one. Drafts are not stored either, so nothing new appears in My events.

### 1.2 Home and finding vendors

After sign-in you land on Home: “Plan your wedding with trusted vendors”, with a section for “Your event” and “Find vendors”.

Pick **Venues**. The list shows four fictional vendors, each with a photo, a Verified badge, rating, sub-city and a starting price. You can search by name and filter by sub-city or sort order.

![Home screen](walkthrough/img/05-home.webp) ![Venue list with photos](walkthrough/img/06-venues.webp)

**What to notice:**
- Photos are stock images and are labelled “Sample image (fictional vendor)” on the vendor page. They are not the vendors' own work. Credits: [`shared/img/CREDITS.md`](../shared/img/CREDITS.md). Only five of the eight categories have photos so far; catering, photo and beauty still use drawn placeholders.
- Prices come in Ethiopian birr and dates show both calendars (for example “9 Miazia 2019 E.C.” beside “17 Apr 2027”).

### 1.3 A vendor's privacy rule

Open **Lens and Light Studio**. It has sections for About, Packages, Check your date, Contact and Reviews. In Contact the phone number is hidden until a booking is confirmed (rule BR-04). Then open **Sheba Garden Hall**, where a booking is already confirmed, and the number is shown as plain text.

![Vendor page where the phone number is hidden](walkthrough/img/07-vendor-phone-hidden.webp) ![Vendor page where the phone number is shown](walkthrough/img/08-vendor-phone-shown.webp)

**What to notice:** the number is not a tap-to-call link, because these numbers are fictional.

### 1.4 Receive and accept a quote

Open the booking for Lens and Light Studio (booking EVT-26002). It shows “Quote received”, a progress list, and the quote: the Classic package at ETB 35,000 with a 20% deposit of ETB 7,000 and a valid-until date. A note says you pay the vendor directly.

![Booking with a received quote](walkthrough/img/09-quote-received.webp)

1. Choose **Accept quote**. A dialog asks “Accept this quote?” and explains that the vendor holds your date and that you then pay the deposit directly to them. The safe choice, **Not yet**, has focus first. Escape closes the dialog and returns focus to the button.

   ![Accept this quote? dialog](walkthrough/img/10-accept-confirm.webp)

2. Choose **Accept quote**. A message says “Quote accepted. Date held for 3 days.” and the status becomes **Awaiting deposit**.

   ![Booking now awaiting deposit](walkthrough/img/11-awaiting-deposit.webp)

### 1.5 Record a payment

1. Go to **Record a payment** from the booking.
2. Enter `999999` as the amount and the reference `TB7K29XQ1`, then submit. Two errors are shown: the amount is more than the ETB 35,000 still to pay, and the reference is already recorded (it belongs to an earlier payment).

   ![Record a payment form](walkthrough/img/12-record-payment.webp) ![Two payment errors in the summary](walkthrough/img/13-payment-errors.webp)

3. Fix them: amount `7000`, a new reference such as `TB-NEW-0001`, then submit.
4. The receipt says “We recorded your payment”. Its status is **Pending**: the vendor must confirm it. Until then the booking stays at **Awaiting deposit** and the vendor's phone number stays hidden.

   ![Payment receipt with Pending status](walkthrough/img/14-receipt.webp)

**What to notice:** this follows spec rule FR-BKG-07. Only a confirmed payment moves a booking to Confirmed, so a customer cannot unlock the vendor's number by typing a reference.

### 1.6 Your event

Open the event “Abel and Meron’s wedding”. The overview has Budget, Next steps and Still to find. Tabs across the top are Overview, Vendors, Tasks, Budget and Guests.

![Event overview](walkthrough/img/15-event.webp)

- **Budget** shows a planned total (ETB 653,000 here) with a suggested split by category, for example “Venues” at 85,000 of ETB 200,000.
- **Guests** counts replies: 32 coming, 7 maybe, 9 declined and 11 with no reply, with **Share invite**, **Preview invite** and **Check-in mode**. Each guest row shows party size, table and reply.

![Budget tab](walkthrough/img/16-budget.webp) ![Guests tab with reply counts](walkthrough/img/17-guests.webp)

### 1.7 Check-in and RSVP

**Check-in mode** is for the wedding day. It notes that it works offline, shows “Arrived”, a sample QR code and a “Find a guest” search. Real QR scanning is not part of the prototype.

The invitation page that guests open is separate: it asks “Will you come?”. Submit it empty to see both errors (name and reply).

![Check-in screen](walkthrough/img/18-checkin.webp) ![Public RSVP page](walkthrough/img/19-rsvp.webp)

### 1.8 States and language

Add `?state=error` to the venue list address to see the error state, “Something went wrong”, with a “Try again” button. The same works for loading and empty. The Amharic text is a draft, shown for layout testing only.

![Error state on the venue list](walkthrough/img/20-error-state.webp) ![Me screen in draft Amharic](walkthrough/img/21-amharic-draft.webp)

---

## 2. Vendor portal

The portal is for a fictional vendor, “Injera and Co.”, on a desktop or tablet. This portal is for the vendors themselves. Eventra staff do not use it: when staff act for a vendor who prefers the phone, they do it from the back office, with a reason, a banner and an audit entry (see part 3.7).

### Who does what

| Person | Signs in with | What they do |
|---|---|---|
| Vendor owner, manager or staff | Phone number and SMS code | Manage their own profile, services, packages and blocked dates; answer requests, send quotations, update delivery status. See only their own business. |
| Eventra staff | Email, password and an authenticator code | Run the marketplace in nine roles. `vendor_manager` approves vendors and sets commission; `finance_officer` confirms payments; `operations_manager` and `event_coordinator` handle bookings and can act for a vendor. |
| Business owner | Staff login | Not a separate role in the spec. Most likely `super_admin` (everything) or `business_admin` (catalog, content, settings, reports). |

At launch the spec expects staff to do most vendor work for them (“concierge mode”, decision D-02). The vendor portal is optional self-service, behind a switch (`vendor.self_service`). With the switch off, a vendor who tries to log in sees an explanatory message. This prototype shows the portal switched on; there is no vendor sign-in screen. The verification standard for vendors (licence, TIN or ID) is still an open question (Q-09).

### 2.1 Dashboard

“Good morning, Injera and Co.” with “Needs your reply”, “Coming up” and “Profile health”. Reply-time badges show whether a request is on time or overdue.

![Vendor dashboard](walkthrough/img/30-vendor-dashboard.webp)

### 2.2 Answer a request

1. Open **Requests**, then the request from Abel Tadesse. It shows the event details and a **Send a quotation** form.
2. Enter a price per guest, for example `450`, and send it. A message says “Quotation sent. The customer is notified.” and you return to the Requests list, where the request now shows “Quote received”.

   ![Request with the quotation form](walkthrough/img/31-vendor-request.webp)
   ![Requests list after sending](walkthrough/img/32-vendor-quote-sent.webp)

### 2.3 Availability and earnings

**Availability** has a calendar with “Block dates” and “Unavailable dates”. **Earnings** lists bookings with their status.

![Availability calendar](walkthrough/img/33-vendor-availability.webp) ![Earnings](walkthrough/img/34-vendor-earnings.webp)

---

## 3. Back office

For the Eventra team. The “Demo: view as” list (top right) changes the role. By default you see the Operations role.

### 3.1 Dashboard

The dashboard shows the last 4, 8 or 12 weeks of marketplace figures: booked value, quote requests, confirmed bookings, commission accrued and median vendor reply time. The data is synthetic and the page says so. Each chart has a **View as table** option, because a chart alone is not accessible to everyone.

![Back office dashboard](walkthrough/img/40-admin-dashboard.webp)

### 3.2 Operations board

Requests move through columns: New requests, Quote sent, Awaiting deposit and Needs action. Badges show how long each has waited against its target.

![Operations board](walkthrough/img/41-admin-ops.webp)

### 3.3 Approve a vendor

1. Open **Vendors**, which lists applications in review with their waiting time.
2. Open “Nyala Caterers (fictional)”. It has a Profile and three Documents: Trade licence, Tax ID (TIN) and Owner ID, all pending.
3. The **Approve** button is disabled while any document is pending. Approve the three documents (each gives “Document approved”), then approve the vendor. The status becomes **Approved** and the message says “Vendor approved. They are told by SMS.”

   ![Vendor list in review](walkthrough/img/42-admin-vendor-queue.webp)
   ![Vendor with pending documents](walkthrough/img/43-admin-vendor-review.webp)
   ![Vendor approved](walkthrough/img/44-admin-vendor-approved.webp)

### 3.4 Finance: confirm a payment

Switch the “Demo: view as” list to **Finance**. The page opens with “Eventra does not hold customer money”, summary figures, and tabs for Needs review, All payments and Commissions. Payments in the worklist are those the vendor has not confirmed after 3 days, or cash payments. Confirm one; a message such as “Payment CASH-0412 confirmed” appears, the payment leaves the list and the count drops.

Only roles with the right permission can do this. The Operations role cannot.

![Finance: payments to review](walkthrough/img/45-admin-finance.webp)
![Finance after confirming a payment](walkthrough/img/45b-admin-payment-confirmed.webp)

### 3.5 Reports

**Reports** offers views such as Bookings by category, by area, trend and value, each with a table view and a CSV download. CSV cells that start with `=`, `+`, `-` or `@` are neutralised so a spreadsheet cannot run them.

![Report: bookings by category](walkthrough/img/46-admin-report.webp)

### 3.6 Permissions

Set the role to **Analyst** and open **Settings**. You see “You do not have access to this page” instead of a blank or broken page. Buttons the role cannot use are replaced by a “No permission” label.

![Settings denied for the Analyst role](walkthrough/img/47-admin-denied.webp)

### 3.7 Acting for a vendor, and the audit trail

1. As **Operations**, open a booking (for example EVT-26002) and choose **Acting as vendor**.
2. A dialog requires a reason. Submit it empty to see the error, then enter one such as “Vendor phoned with the quote”.
3. An orange banner appears on every page: “Acting as Lens and Light Studio (fictional). Your actions are recorded as staff actions on behalf of this vendor.” with **Stop acting**.
4. As **Super admin**, open **Audit log**. The action is listed as `booking.act_as_vendor`. Audit entries cannot be edited or deleted.

![Reason required to act as vendor](walkthrough/img/48-admin-act-as-reason.webp)
![Banner while acting as a vendor](walkthrough/img/49-admin-acting-banner.webp)
![Audit log showing the action](walkthrough/img/50-admin-audit.webp)

---

## 4. Suggested 10-minute demo script

| Minutes | Show | Say |
|---|---|---|
| 0–1 | Start page | Three apps, one fictional wedding in Addis Ababa. No money is held. |
| 1–4 | Customer: sign in, venues, vendor privacy, accept quote, record payment | Phone-first, consent up front, number hidden until confirmed, customer records the payment and the vendor confirms. |
| 4–5 | Customer: event, guests, check-in | Both calendars, RSVP counts, offline check-in. |
| 5–6 | Vendor: request and quotation | Fast replies are tracked and measured. |
| 6–9 | Back office: dashboard, approve vendor, finance, act-as and audit | Staff can help vendors by phone, but every such action needs a reason and is recorded. |
| 9–10 | Role switch to Analyst | Roles limit what each person can see and do. |

## 5. What the prototype does not show

- **No real backend.** Nothing is saved to a server. The three apps do not share data (see part 0).
- **No real SMS, payment, QR scanning or maps.** The sign-in code is fixed at 123456.
- **Photos are generic stock** for five of eight categories and none is specifically Ethiopian. A native review of the Amharic text is also outstanding.
- **Dates:** the date fields on forms use your browser's own format, not the Ethiopian calendar.

## 6. How the guide was checked

- Screenshots were taken by script (`tests/walkthrough.mjs`) driving the running prototype, so each shows a real state. Run `node walkthrough.mjs` in `tests` (with the local server on port 8099) to recreate them.
- Quoted interface text, in curly quotes, was matched against the text recorded from each screen.
- The prototype's own checks cover the behaviour described here: `node e2e.mjs` (62 checks) and `node routes.mjs customer|vendor|admin` (accessibility with axe).
- Not checked: how the guide reads to someone seeing the prototype for the first time, and any screen reader or non-Chrome browser.
