# Coolify deployment

Deploy `compose.coolify.yml` from the `deploy/jff-pilot` branch as a Docker Compose application. Route the HTTPS domain to `web` on port `3000`. The worker, scheduler, PostgreSQL, Redis and backup service use the private Compose network.

Set `OPENREPLY_URL` to the canonical HTTPS origin. Set `OPENREPLY_ALLOWED_EMAILS` to the comma-separated list of initial administrators who may create workspaces. This Compose file enables invitation-only sign-in. Invite teammates under **Settings → Team**. Anyone with a valid invitation or an existing workspace membership can sign in without changing the environment variables. Set `OPENREPLY_EMAIL_FROM` to a verified sender and configure either `OPENREPLY_EMAIL_SERVER` or `OPENREPLY_RESEND_API_KEY`.

Store unique random values for `OPENREPLY_AUTH_SECRET`, `OPENREPLY_CRON_SECRET`, `OPENREPLY_DB_PASSWORD` and `OPENREPLY_REDIS_PASSWORD` in Coolify. Use URL-safe passwords for PostgreSQL and Redis. Generate `OPENREPLY_ENCRYPTION_KEY` with `openssl rand -hex 32` and keep a recoverable copy beside the database backup credentials.

PostgreSQL and Redis use persistent volumes. The backup service writes a validated PostgreSQL archive to `postgres-dumps` at startup and once a day. Configure off-server backups of that volume in Coolify and test restoring an archive before onboarding clients.

Verify `/api/health`, a magic-link sign-in and a campaign on a test account after deployment.

## Unified Login

For a direct Meta connection, set `OPENREPLY_META_APP_ID`, `OPENREPLY_META_LOGIN_CONFIG_ID`, `OPENREPLY_FACEBOOK_APP_SECRET` and a random `OPENREPLY_WEBHOOK_VERIFY_TOKEN` on the application. Store the app secret and verification token as protected runtime variables. Register `/api/instagram/callback` on this deployment's HTTPS origin as the OAuth redirect and `/api/webhook` on the same origin as the callback under **API setup with Unified login**. See [the Meta setup instructions](setup.md#apps-that-only-offer-unified-login) for the configuration, permissions and webhook subscriptions. The variables are optional for Zernio installations.

## Updating the fork

Keep `main` aligned with the upstream project and merge updates into the deployment branch. Keep Coolify auto-deployment disabled while reviewing updates.

```sh
git fetch upstream
git switch deploy/jff-pilot
git merge upstream/main
npm ci
npm audit --omit=dev
npm run build
npm test
```

Test the Compose stack with a disposable database before deploying a new commit. Back up the production database before applying migrations.
