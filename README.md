# Swing Lab

Swing Lab web app, hosted on Firebase Hosting.

The app lives in `public/index.html` as a single self-contained HTML file.

## Deploying manually

1. Install the Firebase CLI: `npm install -g firebase-tools`
2. Log in: `firebase login`
3. Set your project ID in `.firebaserc` (replace `YOUR_FIREBASE_PROJECT_ID`),
   or run `firebase use --add` to pick it interactively.
4. Deploy: `firebase deploy --only hosting`

Your site will be live at `https://<project-id>.web.app`.

## Automatic deploys (GitHub Actions)

Every push to `main` deploys automatically via
`.github/workflows/firebase-deploy.yml`. One-time setup:

1. In the [Firebase console](https://console.firebase.google.com), create a
   project (or use an existing one).
2. Generate a service account for deploys:
   `firebase init hosting:github` does this for you, or create one manually in
   Google Cloud IAM with the *Firebase Hosting Admin* role and download its
   JSON key.
3. In the GitHub repo settings, add two Actions secrets:
   - `FIREBASE_SERVICE_ACCOUNT` — the full JSON key contents
   - `FIREBASE_PROJECT_ID` — your Firebase project ID
