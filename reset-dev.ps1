$ErrorActionPreference = "Stop"

Remove-Item Env:NEXT_PUBLIC_SUPABASE_URL -ErrorAction SilentlyContinue
Remove-Item Env:NEXT_PUBLIC_SUPABASE_ANON_KEY -ErrorAction SilentlyContinue

$url = Read-Host "Supabase URL (Project URL)"
$key = Read-Host "Supabase anon key (public)"

if ([string]::IsNullOrWhiteSpace($url) -or [string]::IsNullOrWhiteSpace($key)) {
  Write-Error "URL и ключ не должны быть пустыми"
}

$lines = @(
  "NEXT_PUBLIC_SUPABASE_URL=$url"
  "NEXT_PUBLIC_SUPABASE_ANON_KEY=$key"
)

Set-Content -Path ".env.local" -Value $lines -Encoding utf8

if (Test-Path ".next") {
  Remove-Item -Recurse -Force ".next"
}

npm run dev
