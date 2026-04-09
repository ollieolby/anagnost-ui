# Anagnost UI

Frontend for the live `academic-epub` FastAPI service.

## Production Backend

This UI is fixed to the deployed API:

```text
https://anagnost.onrender.com
```

Users do not need to enter the API URL manually.

## Local Development

```bash
npm install
npm run dev
```

The Vite dev server will print a local URL, usually `http://localhost:5173`.

## GitHub Pages Hosting

This repo is set up to build as a static site for GitHub Pages.

### Build locally

```bash
npm run build
```

### Deploy with GitHub Actions

This repo already includes:

- `.github/workflows/deploy-pages.yml`

To deploy it:

1. Push this repo to GitHub.
2. Open the repository in GitHub.
3. Go to `Settings`.
4. Open `Pages` in the left sidebar.
5. Under `Build and deployment`, set `Source` to `GitHub Actions`.
6. Push to `main` or `master`.
7. GitHub Actions will build and publish the site automatically.

The site URL will usually be:

```text
https://YOUR_GITHUB_USERNAME.github.io/REPOSITORY_NAME/
```

## Product Notes

- The UI wakes the Render backend via `/health` when needed.
- The activity log is user-facing and explains cold starts and failures clearly.
- OpenRouter cleanup remains optional and uses the user's own key.
