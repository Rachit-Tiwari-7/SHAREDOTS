# Homebrew Tap for RemoteDots AI

## Setup

Create a new GitHub repo called `remotedots-ai/homebrew-remotedots-ai` and push the `Casks/` directory to it.

```bash
gh repo create remotedots-ai/homebrew-remotedots-ai --public --description "Homebrew tap for RemoteDots AI Desktop"
git clone https://github.com/remotedots-ai/homebrew-remotedots-ai.git
cp -r Casks/ homebrew-remotedots-ai/
cd homebrew-remotedots-ai
git add . && git commit -m "Add remotedots-ai cask" && git push
```

Users install with:
```bash
brew install remotedots-ai/remotedots-ai/remotedots-ai
```

## Updating for a new release

After each desktop release:

1. Download the `.dmg` from the GitHub release
2. Get the SHA256: `shasum -a 256 RemoteDots AI*.dmg`
3. Update `version` and `sha256` in `Casks/remotedots-ai.rb`
4. Push to the tap repo
