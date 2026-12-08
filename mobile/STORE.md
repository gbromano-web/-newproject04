# Store listing notes (App Store Connect and Google Play)

Not legal advice: have the Privacy notice reviewed together with the website's.

## Basics
- **Name:** Go Search Property · **Subtitle:** Homes in the Philippines and the UAE
- **Category:** Lifestyle (Apple) / House & Home (Google)
- **Privacy policy URL:** https://gosearchproperty.com/privacy · **Support URL:** https://gosearchproperty.com/contact
- **Age rating:** 4+ / Everyone (no user-generated content shown, no purchases in the app)
- **Account:** buyers don't need one, so Apple's account-deletion rule doesn't apply to this version.

## What the app collects (answer the questionnaires with this)
| Data | When | Purpose | Linked to the person | Tracking |
| --- | --- | --- | --- | --- |
| Name, email, phone (optional), message | Only when the buyer sends an inquiry | Sent to that listing's agent to reply (App functionality) | Yes | No |
| Hashed IP address | Inquiries and "Show number" | Rate limiting and abuse prevention (Security) | No | No |
| Saved homes, chosen country | On the phone only | Never leaves the device | — | — |

- No advertising SDKs, no analytics SDKs, no location, camera, microphone or contacts access.
- Data is encrypted in transit (HTTPS).
- Deletion: a buyer asks through /contact; the admin logs it on /admin/data-requests and erases it within 15 days (playbook 3.23).
- Google "Data safety": Personal info → Name, Email, Phone number: collected, not shared with third parties except the listing agent the buyer chose to contact (that counts as user-initiated), not optional only for inquiries.

## Screenshots needed
- iPhone 6.9" (1320×2868) and 6.5", iPad 13" if `supportsTablet` stays on; Android phone (min 2), feature graphic 1024×500.
