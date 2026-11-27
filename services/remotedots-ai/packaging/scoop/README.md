# Scoop Bucket for RemoteDots AI

## Setup

Create a new GitHub repo called `remotedots-ai/scoop-remotedots-ai` and push `remotedots-ai.json` to a `bucket/` directory.

```bash
gh repo create remotedots-ai/scoop-remotedots-ai --public --description "Scoop bucket for RemoteDots AI"
git clone https://github.com/remotedots-ai/scoop-remotedots-ai.git
mkdir -p scoop-remotedots-ai/bucket
cp remotedots-ai.json scoop-remotedots-ai/bucket/
cd scoop-remotedots-ai
git add . && git commit -m "Add remotedots-ai manifest" && git push
```

Users install with:
```powershell
scoop bucket add remotedots-ai https://github.com/remotedots-ai/scoop-remotedots-ai
scoop install remotedots-ai
```

## How it works

Scoop downloads and extracts the portable `.zip` build (not the NSIS installer).
Extracted files don't carry the Mark of the Web, so Windows SmartScreen won't trigger.
Python dependencies are installed automatically by the app on first launch.

## Updating for a new release

After each desktop release:

1. Download the portable `.zip` from the GitHub release
2. Get the SHA256: `certutil -hashfile RemoteDots AI*.zip SHA256`
3. Update `version`, `url`, and `hash` in `bucket/remotedots-ai.json`
4. Push to the bucket repo
