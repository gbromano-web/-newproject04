# Go Search Property: mobile app (iOS and Android)

Expo (SDK 58) app for buyers and agents.

- **Buyers:** search both countries, listing details with photos, saved homes (kept on the phone), inquiries, "Show number", WhatsApp and Viber.
- **Agents ("For agents" tab):** sign in, the Leads CRM (stages, Viewing as Agent / Team lead / Admin, hidden contacts with recorded reveal, notes, history, call / WhatsApp / email the buyer) and a push alert for every new lead.
It reads the website's public API (`/api/v1/listings`) and sends leads to the same
endpoints as the website, so every lead lands in the agent's Leads CRM.

| | |
| --- | --- |
| Bundle id / package | `com.gosearchproperty.app` |
| API | `EXPO_PUBLIC_API_URL` (default `https://gosearchproperty.com`) |
| Code | `src/app` (screens, Expo Router), `src/lib` (API, agent sign-in `agent-api.ts`, push `push.ts`, formats, storage), `src/components` |
| Agent session | Tokens in the phone's secure storage (Keychain / Keystore); the password is never stored |

## Run it

```bash
cd mobile
npm install
npx expo start            # scan the QR code with Expo Go, or press i / a for a simulator
npx tsc --noEmit && npx expo lint
```

Against a local site: `EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3000 npx expo start`.

## Store builds (owner steps)

1. Create a free Expo account at expo.dev, then `npx eas-cli@latest login` and `npx eas-cli@latest init` (adds the project id to app.json).
2. `npx eas-cli@latest build --platform all --profile production` builds both apps in Expo's cloud (no Mac needed). EAS asks for your Apple Developer sign-in once to create the signing certificate; never put Apple or Google passwords in this repo.
3. `npx eas-cli@latest submit --platform ios` / `--platform android` uploads to App Store Connect / Google Play (internal testing first).
4. Store listings need: screenshots, the privacy policy URL (`https://gosearchproperty.com/privacy`), a support URL (`/contact`), and the data-safety / privacy answers in `STORE.md`.
