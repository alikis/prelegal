#!/bin/bash
set -e
cd "$(dirname "$0")/.."
docker compose build
docker compose push
echo "Image pushed to Docker Hub: alikis/prelegal:latest"
