This is a Next.js app for managing voucher sales, customer balances, transactions, and analytics.

## Local development

On Windows, run the installer script once:

```bat
install-and-run.cmd
```

That single file installs dependencies and starts the app.

You can also run it manually:

```bash
npm install
npm run dev
```

Open http://localhost:3000 to view the app.

## Vercel deployment

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Set these environment variables in Vercel:
   - NEXT_PUBLIC_FIREBASE_API_KEY
   - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
   - NEXT_PUBLIC_FIREBASE_PROJECT_ID
   - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
   - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
   - NEXT_PUBLIC_FIREBASE_APP_ID
4. Deploy.

The app expects Firebase Authentication and Firestore to be enabled in your Firebase project.

## Environment template

A sample environment file is available at .env.example.
