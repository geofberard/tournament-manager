#!/usr/bin/env bash

set -euo pipefail

if [[ $# -ne 2 || -z "$1" ]]; then
  echo "Usage: $0 <project-id> <start|stop>" >&2
  exit 1
fi

PROJECT_ID="$1"

case "$2" in
  start) POLICY="ALWAYS" ;;
  stop)  POLICY="NEVER" ;;
  *) echo "Expected start or stop" >&2; exit 1 ;;
esac

gcloud sql instances patch "${PROJECT_ID}-db" \
  --project "$PROJECT_ID" \
  --activation-policy "$POLICY" \
  --quiet
