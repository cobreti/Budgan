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

GitHub signs in to Google Cloud with [Workload Identity Federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation): each run gets temporary credentials, and only the `main` branch of this repository can get them. No key is created or stored.

### Set up once

1. Open [Cloud Shell](https://shell.cloud.google.com/) and run the following, with your project ID on the first line:

```bash
PROJECT_ID=<project-id>
REPO=cobreti/Budgan
NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
SA=github-deploy@$PROJECT_ID.iam.gserviceaccount.com

gcloud services enable iamcredentials.googleapis.com sts.googleapis.com --project $PROJECT_ID

# The account that deploys, limited to Firebase Hosting
gcloud iam service-accounts create github-deploy --project $PROJECT_ID
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member serviceAccount:$SA --role roles/firebasehosting.admin

# Trust GitHub's tokens, for this repository's main branch only
gcloud iam workload-identity-pools create github --location global --project $PROJECT_ID
gcloud iam workload-identity-pools providers create-oidc budgan \
  --location global --project $PROJECT_ID --workload-identity-pool github \
  --issuer-uri https://token.actions.githubusercontent.com \
  --attribute-mapping google.subject=assertion.sub,attribute.repository=assertion.repository \
  --attribute-condition "assertion.repository=='$REPO' && assertion.ref=='refs/heads/main'"

# Let that repository use the account
gcloud iam service-accounts add-iam-policy-binding $SA --project $PROJECT_ID \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"

echo "FIREBASE_PROJECT_ID=$PROJECT_ID"
echo "GCP_SERVICE_ACCOUNT=$SA"
echo "GCP_WORKLOAD_IDENTITY_PROVIDER=projects/$NUMBER/locations/global/workloadIdentityPools/github/providers/budgan"
```

2. In the GitHub repository, open **Settings > Environments**, create an environment named `firebase` and add the three values printed at the end as **environment variables**. None of them is a secret. It is also a good idea to limit the environment's deployment branches to `main`.

If you had already set up a JSON key, delete it in Google Cloud and remove the `FIREBASE_SERVICE_ACCOUNT` secret from GitHub.
