# FreshCo Deli handover checklist

This is a checklist for the owner and developer to complete together; it is not a record that access has already been transferred. Never put passwords, API keys or customer details in this document.

- [ ] **Storefront:** Review https://freshcodeli.com.au on desktop and mobile, including product names, prices, availability, imagery and Click & Collect information.
- [ ] **Admin:** Geeta signs in at https://freshcodeli.com.au/admin/login with her verified account and tests editing a non-critical product. Keep credentials private. Product options have a title, unique SKU, price, stock and optional weight. Draft products are hidden; a zero price is Price pending. Removing a saved option sets its stock to zero rather than erasing its order history.
- [ ] **Product information:** Country of origin can be added to a product description if verified from the supplier or packaging. A separate structured field and arbitrary custom fields are not currently available.
- [ ] **Orders:** Verify the admin Orders & customer contacts page with an authorised account. It displays the latest 100 checkout attempts and their payment status; check payment is confirmed before preparing an order. Refunds and payment administration are handled in Stripe, not this screen.
- [ ] **Payments:** The Stripe account owner receives appropriate access, rotates any exposed keys and confirms the live webhook and a real payment/refund test through an agreed safe procedure. Do not place card or secret information in email.
- [ ] **Visitor statistics:** Confirm who owns the Vercel project and whether Web Analytics is enabled and collecting data. It is not currently shown in the FreshCo admin panel; access to Vercel may be required. Check privacy disclosures before enabling new tracking.
- [ ] **Images:** Obtain supplier permissions or replace any images without documented commercial-use rights. Google search results alone do not grant permission.
- [ ] **Domain and hosting:** Confirm control of GoDaddy DNS, Vercel hosting and the Neon database/auth/storage project; share access through each provider's normal invitation process, not passwords.
- [ ] **Reliability:** Monitor Neon usage and quota. A database quota error previously interrupted service; the quota reset restored database availability, but future usage can cause another interruption. Confirm appropriate plan and monitoring with the account owner.
- [ ] **Recovery:** Verify backup/restore options and ownership, document support contacts, and agree who maintains the site and handles updates after handover.
- [ ] **Sign-off:** Owner tests admin sign-in, catalogue edits, order visibility and the collection checkout flow; record outstanding items before final acceptance.
