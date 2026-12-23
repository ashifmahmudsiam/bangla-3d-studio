#!/bin/sh
# স্টুডিও আর AI Gateway চালু করা (Linux, macOS)
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Node.js 22.13 or newer is needed: https://nodejs.org"; exit 1; }
exec node gateway/start.js "$@"
