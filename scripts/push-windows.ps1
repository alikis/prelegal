Set-Location "$PSScriptRoot\.."
docker compose build
docker compose push
Write-Host "Image pushed to Docker Hub: alikis/prelegal:latest"
