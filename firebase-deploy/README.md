# Deploy to Firebase Hosting

Publishes the PWA build of `web/` as a static site.

| File | Purpose |
|---|---|
| `firebase.json` | Hosting settings: single-page app rewrite and cache headers |
| `build.ps1` | Installs, tests, builds and stages the app in `firebase-deploy/dist` |
| `deploy.ps1` | Runs `build.ps1`, then deploys to Firebase Hosting |

## Create the Firebase project (once)

1. In the [Firebase console](https://console.firebase.google.com/), create a project and note its **project ID**.
2. In the project, open **Hosting** and select **Get started**. You can skip the commands it suggests.

## Deploy from your machine

Requirements: Node.js 24, [PowerShell 7](https://learn.microsoft.com/powershell/scripting/install/installing-powershell) and the Firebase CLI.

```bash
npm install -g firebase-tools
firebase login
pwsh firebase-deploy/deploy.ps1 -ProjectId <project-id>
```

You can set the `FIREBASE_PROJECT_ID` environment variable instead of passing `-ProjectId`.

| Switch | Effect |
|---|---|
| `-SkipTests` | Builds without running the unit tests |
| `-SkipBuild` | Deploys what is already in `firebase-deploy/dist` |

To try the hosting setup locally without a Firebase project:

```bash
pwsh firebase-deploy/build.ps1
cd firebase-deploy
firebase emulators:start --only hosting --project demo-budgan
```

## Deploy from GitHub

The workflow [firebase-hosting.yml](../.github/workflows/firebase-hosting.yml) deploys the live site on each push to `main` that changes `web/`, `firebase-deploy/` or the workflow. You can also start it from the **Actions** tab. It stops if a unit test fails.

Set it up once:

1. In the [Google Cloud console](https://console.cloud.google.com/iam-admin/serviceaccounts), select the Firebase project and create a service account with the **Firebase Hosting Admin** role.
2. Create a JSON key for that account and download it.
3. In the GitHub repository, under **Settings > Secrets and variables > Actions**, add:
   - a secret named `FIREBASE_SERVICE_ACCOUNT` containing the whole JSON key,
   - a variable named `FIREBASE_PROJECT_ID` containing the project ID.
4. Delete the downloaded key file. Do not commit it.
