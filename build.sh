#!/bin/sh
set -e

export LANG=C.UTF-8
export LC_ALL=C.UTF-8

# Vercel provides VERCEL_URL (e.g. my-app.vercel.app) — used for absolute asset URLs in HTML
if [ -n "$VERCEL_URL" ]; then
  export APP_URL="https://${VERCEL_URL}"
fi

export APP_ENV="${APP_ENV:-production}"

# Install PHP 8.2 (available on Vercel's Amazon Linux 2023 image; 8.3 is not in repos)
dnf clean metadata
dnf install -y php8.2 php8.2-{common,mbstring,gd,bcmath,xml,cli,intl,zip}
dnf install -y wget curl

# Vite 8 requires Node 20+; Amazon Linux default is Node 18
curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
dnf install -y nodejs
node -v
npm -v

# Use PHP 8.2 binary explicitly
if command -v php8.2 >/dev/null 2>&1; then
  ln -sf "$(command -v php8.2)" /usr/local/bin/php
else
  ln -sf "$(command -v php)" /usr/local/bin/php
fi

php -v

# Install Composer
EXPECTED_CHECKSUM="$(wget -q -O - https://composer.github.io/installer.sig)"
php -r "copy('https://getcomposer.org/installer', 'composer-setup.php');"
ACTUAL_CHECKSUM="$(php -r "echo hash_file('sha384', 'composer-setup.php');")"

if [ "$EXPECTED_CHECKSUM" != "$ACTUAL_CHECKSUM" ]; then
  echo 'ERROR: Invalid Composer installer checksum' >&2
  rm -f composer-setup.php
  exit 1
fi

php composer-setup.php --quiet
rm -f composer-setup.php

# APP_KEY must be set in Vercel env. Vercel only ships PHP 8.2; ignore platform checks for the static export build.
php composer.phar install --no-interaction --prefer-dist --optimize-autoloader --no-dev --ignore-platform-reqs

# Frontend build (must run before SSG; remove Vite dev "hot" file if present)
rm -f public/hot
npm ci
npm run build

# Statamic static site
php please stache:warm -n -q
php please ssg:generate
