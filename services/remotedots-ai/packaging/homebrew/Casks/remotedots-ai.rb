cask "remotedots-ai" do
  version "0.1.0-alpha.1"
  sha256 "REPLACE_WITH_SHA256"

  url "https://github.com/remotedots-ai/remotedots-ai/releases/download/desktop-v#{version}/RemoteDots AI.Desktop_#{version}_aarch64.dmg"
  name "RemoteDots AI Desktop"
  desc "AI-powered remote desktop control from your phone"
  homepage "https://remotedots-ai.app"

  depends_on macos: ">= :ventura"

  app "RemoteDots AI Desktop.app"

  zap trash: [
    "~/Library/Application Support/com.remotedots.ai.desktop",
    "~/Library/Caches/com.remotedots.ai.desktop",
    "~/.remotedots-ai",
  ]
end
