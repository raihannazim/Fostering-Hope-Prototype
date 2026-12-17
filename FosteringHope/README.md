# Fostering Hope — Lower Bucks County Foster-Share Closet

A donation and inventory management web application built for MIS 3502, Project 4. This project improves on the original donation system by adding a real, database-backed inventory and donation pledge workflow in place of static or locally-stored data.

## Project Goal

The assignment asked us to improve two areas of the existing site:

1. **The donation system** — allowing donors to browse a wishlist catalog, add items to a cart, and submit a donation pledge tied to their account.
2. **Inventory management** — giving administrators a way to add, edit, and delete wishlist items, with stock levels and need (priority) calculated and displayed automatically.

## What We Built

- **Live, database-backed inventory catalog** — Donors can browse items filtered by category (Clothing, Baby Supplies, Hygiene, School Supplies, Bags of Hope) and sorted by priority, name, or price. Each item shows a live stock progress bar and an automatically calculated priority badge (High / Medium / Low need, or Fully Stocked) based on how close it is to its target quantity.
- **Donation cart and pledge workflow** — Users can add items to a cart (capped at the remaining need so no item is over-pledged), adjust quantities, and submit a donation pledge. No payment is processed — the system generates a pledge/order record, and the donor purchases and drops off or ships the items themselves.
- **Account system** — Visitors can sign up, log in, or continue as a guest. Guests can browse and pledge but authentication is required to finalize an order.
- **Admin dashboard** — Logged-in administrators get access to three management pages:
  - **Manage Inventory** — add, edit, and delete wishlist items (name, category, size/age, stock, target quantity, price, description). Deleting an item preserves historical pledge data.
  - **Manage User Accounts** — view all registered accounts and delete an account if needed (deleting a user preserves their past donation pledges, shown as "Guest / Unlinked").
  - **Donation Pledges** — view all submitted pledges across all donors, including items, delivery method (drop-off or ship), and estimated total value.
- **Backend** — A REST API built with AWS Lambda and API Gateway, backed by a MySQL database, handling authentication (session tokens), inventory CRUD operations, user management, and order/pledge submission. Full endpoint documentation is in `project4-openapi.yaml`.

## Tech Stack

- **Frontend:** HTML, CSS (Bootstrap 5), vanilla JavaScript + jQuery
- **Backend:** AWS Lambda (Node.js), AWS API Gateway
- **Database:** MySQL
- **Fonts:** Google Fonts (Lora, Cabin Sketch)

## Accessing the Admin Dashboard

To view and manage inventory, user accounts, and donation pledges, log in with the admin account:

- **Username:** `sally`
- **Password:** `xyz123`

Logging in as an admin automatically redirects to the inventory management view and unlocks the admin navigation (Manage Inventory, Manage User Accounts, Donation Pledges) in place of the standard donor navigation.

## File Structure

```
index.html
css/
  └── app.css
js/
  └── app.js
project4-openapi.yaml   (API reference documentation)
```
