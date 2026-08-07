---
name: Windows local setup
description: Cross-platform setup behavior for developers running the imported app from Windows PowerShell
---

The local database setup command must be driven by Node.js rather than requiring Bash/WSL. Windows developers may have PowerShell and Node installed but no WSL Linux distribution, so a shell-only setup command fails before schema sync or seeding starts.

**Why:** The imported app is commonly run from a Windows checkout, and invoking a `.sh` script through pnpm makes Windows redirect to WSL and fail when no distribution is installed.

**How to apply:** Keep `pnpm setup:local` pointed at a Node runner that selects `pnpm.cmd` on Windows and `pnpm` elsewhere. Shell wrappers used by Linux task workflows can delegate to the same runner.