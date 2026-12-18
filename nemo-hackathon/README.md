# Nemo – AI Personal Finance Companion (Hackathon prototype)

```
nemo-hackathon/
├─ backend/    Node.js + Express + SQLite (auth, profile, income/expenses/budget/goals, PDF/CSV statement parsing, AI chat)
└─ frontend/   React Native + Expo app (splash, auth, onboarding, dashboard, money, Nemo chat + history, settings, reminders)
```

## 1. Run the backend
```
cd backend
npm install
npm start          # http://localhost:4000
```
Optional: copy `.env.example` to `.env` values into your shell (`ANTHROPIC_API_KEY=...`) to make Nemo answer with an LLM. Without a key Nemo answers with built-in rules over the user's own data (it never invents numbers).

## 2. Run the app
```
cd frontend
# edit src/config.js -> API_URL = http://<your-computer-LAN-IP>:4000
npm install
npx expo install --fix     # aligns package versions with your Expo SDK
npx expo start             # scan the QR with Expo Go (phone and computer on the same Wi-Fi)
```

## 3. Build the APK to submit
```
npm i -g eas-cli
eas login
eas build -p android --profile preview     # gives a download link to the .apk
```
For the APK, the backend must be reachable from the phone: deploy `backend/` (Render, Railway, Fly.io) and set `API_URL` to that https URL before building.

## Notes
- Voice onboarding: the web demo has it; in this native build onboarding is manual (voice needs a dev build with a speech module).
- Bank statements: text-based PDFs and CSVs are parsed; scanned PDFs need OCR (not included).
- Database: SQLite file `backend/nemo.db` (created automatically).

## Demo files
`sample-statement.pdf` and `sample-statement.csv` in the project root can be uploaded in Money → Statement. The app also has a "Try a sample statement" button.
