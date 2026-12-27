#!/bin/bash
# Tools for a user-run Claude Code box: Node 22, Claude Code, Chrome, Blender. No credentials.
mkdir -p /workspace/out/shots; cd /workspace; exec > /workspace/setup.log 2>&1
( while kill -0 $$ 2>/dev/null; do touch /workspace/busy; sleep 30; done ) & HB=$!
trap 'kill $HB 2>/dev/null' EXIT
say(){ echo "== $(date +%H:%M:%S) $*"; }
export DEBIAN_FRONTEND=noninteractive
A="apt-get -o DPkg::Lock::Timeout=600 -y -qq"
say apt; $A update; $A install git curl ca-certificates xz-utils aria2 tmux vulkan-tools libvulkan1 libxrender1 libxi6 libxkbcommon0 libsm6 libxext6 libx11-6 libxfixes3 libxxf86vm1 libgl1 libegl1 fonts-noto-cjk >/dev/null; say apt $?
node -v 2>/dev/null | grep -q '^v22' || { curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && $A install nodejs >/dev/null; }; say node $(which node) $(node -v)
curl -fsSL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb && $A install /tmp/chrome.deb >/dev/null; rm -f /tmp/chrome.deb; say chrome $(google-chrome --version)
curl -fsSL https://claude.ai/install.sh | bash; ln -sf /root/.local/bin/claude /usr/local/bin/claude; say claude $(claude --version)
( aria2c -c -x8 -s8 --file-allocation=none --console-log-level=warn --summary-interval=60 -o blender.tar.xz https://download.blender.org/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz || aria2c -c -x8 -s8 -o blender.tar.xz https://mirrors.ocf.berkeley.edu/blender/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz ) && mkdir -p blender && tar -xJf blender.tar.xz -C blender --strip-components=1 && rm blender.tar.xz && ln -sf /workspace/blender/blender /usr/local/bin/blender; say $(blender --version | head -1)
say TOOLS_DONE
