# Secrets & environment variables

**Never commit real API keys, passwords, or JWT secrets to GitHub.**

## What was set up

| File | Committed? | Purpose |
|------|------------|---------|
| `backend/src/main/resources/application.properties` | ✅ Yes | Safe placeholders + `${ENV}` defaults |
| `backend/.../application-local.properties` | ❌ No (gitignored) | Your real local secrets |
| `backend/.../application-local.properties.example` | ✅ Yes | Template for teammates |
| `backend/.env.example` | ✅ Yes | Template for cloud hosts |
| `frontend/.env.example` | ✅ Yes | `VITE_API_URL` template |
| `frontend/.env.local` | ❌ No | Local frontend API URL |
| Root `.gitignore` | ✅ Yes | Blocks `.env`, `application-local.properties` |

## Local development

1. Ensure you have:

```bash
backend/src/main/resources/application-local.properties
```

(Created for you once; if missing, copy from `application-local.properties.example`.)

2. Profile `local` is default (`spring.profiles.active=local`), so local secrets load automatically.

3. Frontend:

```bash
cd frontend
cp .env.example .env.local   # if needed
npm run dev
```

## Variable reference (backend)

| Env var | Property | Description |
|---------|----------|-------------|
| `DB_URL` | `spring.datasource.url` | JDBC URL |
| `DB_USERNAME` | `spring.datasource.username` | DB user |
| `DB_PASSWORD` | `spring.datasource.password` | DB password |
| `JWT_SECRET` | `app.jwt.secret` | HMAC secret (32+ chars) |
| `JWT_EXPIRATION_MS` | `app.jwt.expiration-ms` | Token lifetime |
| `JUDGE0_API_KEY` | `judge0.api.key` | RapidAPI key |
| `JUDGE0_API_URL` | `judge0.api.url` | Judge0 base URL |
| `JUDGE0_API_HOST` | `judge0.api.host` | RapidAPI host header |
| `MAIL_USERNAME` | `spring.mail.username` | SMTP user |
| `MAIL_PASSWORD` | `spring.mail.password` | Gmail **App Password** |
| `MAIL_HOST` | `spring.mail.host` | Default `smtp.gmail.com` |
| `PORT` | `server.port` | HTTP port |
| `SPRING_PROFILES_ACTIVE` | — | Use `prod` on cloud (skip local file) |
| `GOOGLE_CLIENT_ID` | `app.google.client-id` | Google OAuth **Web** Client ID |

## Google Sign-In setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials.
2. Create **OAuth client ID** → Application type **Web application**.
3. Authorized JavaScript origins (examples):
   - `http://localhost:5173`
   - `http://localhost:4173`
   - your production frontend origin (e.g. `https://your-app.vercel.app`)
4. Authorized redirect URIs can be the same origins (GIS ID token flow mainly needs origins).
5. Copy the **Client ID** (ends with `.apps.googleusercontent.com`).
6. Backend (`application-local.properties` or env):

```properties
app.google.client-id=YOUR_ID.apps.googleusercontent.com
```

7. Frontend (`frontend/.env` or `.env.local`):

```env
VITE_GOOGLE_CLIENT_ID=YOUR_ID.apps.googleusercontent.com
```

Use the **same** Client ID on both sides. Restart backend and Vite after changing.

## Deploy (Render / Railway / etc.)

1. Set `SPRING_PROFILES_ACTIVE=prod` (or leave blank and only use env vars).
2. Add each env var in the host dashboard (do **not** upload `application-local.properties`).
3. Frontend build env: `VITE_API_URL=https://your-api.example.com/api`

## If secrets were already pushed to GitHub

Git history still contains them. You must:

1. **Rotate every secret** (new DB password, new JWT secret, new RapidAPI key, new Gmail app password).
2. Optionally purge history (`git filter-repo` / BFG) or make the repo private and rotate anyway.
3. Never re-commit the old keys.

### Rotate checklist

- [ ] PostgreSQL password  
- [ ] `JWT_SECRET` (forces all users to re-login)  
- [ ] RapidAPI Judge0 key  
- [ ] Gmail App Password (Google Account → Security → App passwords)  

## Quick check before `git push`

```bash
# From repo root — should find NO real keys
git status
git check-ignore -v backend/src/main/resources/application-local.properties
# Should print that the file is ignored

# Search for accidental secrets in tracked files
git grep -i "rapidapi\|app.password\|lpfajc\|db6dd1" || echo "OK: no known leaked patterns in index"
```
