#!/usr/bin/env bash
set -euo pipefail

# Leave conservative headroom in every reported usage window.
if ! jq -es '
  length == 1 and
  (.[0].usage as $usage |
    ($usage|type) == "object" and
    all(["rolling","weekly","monthly"][];
      $usage[.] as $window |
      ($window|type) == "object" and
      $window.status == "ok" and
      ($window.percent|type) == "number" and
      $window.percent >= 0 and $window.percent < 50))
' >/dev/null; then
  echo "OpenCode quota unavailable or below required headroom; inference skipped." >&2
  exit 1
fi
echo "OpenCode quota headroom verified."
