#!/bin/sh
set -e

# Vercel provides VERCEL_URL (e.g. my-app.vercel.app) — used for absolute asset URLs in HTML
if [ -n "$VERCEL_URL" ]; then
  export APP_URL="https://${VERCEL_URL}"
fi

export APP_ENV="${APP_ENV:-production}"

# Install PHP (Amazon Linux 2023 on Vercel)
dnf clean metadata
dnf install -y php8.3 php8.3-{common,mbstring,gd,bcmath,xml,fpm,intl,zip,fileinfo}
dnf install -y wget nodejs npm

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

# PHP dependencies (APP_KEY must be set in Vercel env — do not generate here)
php composer.phar install --no-interaction --prefer-dist --optimize-autoloader --no-dev

# Frontend build (must run before SSG; remove Vite dev "hot" file if present)
rm -f public/hot
npm ci
npm run build

# Statamic static site
php please stache:warm -n -q
php please ssg:generate
