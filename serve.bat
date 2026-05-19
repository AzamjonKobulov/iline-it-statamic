@echo off
cd /d "%~dp0"
echo.
echo  Statamic: http://127.0.0.1:8080
echo  (Also run: npm run dev)
echo.
php -d opcache.enable=0 artisan serve --port=8080
