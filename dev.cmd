@echo off
rem Modo desenvolvimento (detalhes em dev.mjs). Ctrl+C fecha tudo.
cd /d "%~dp0"
node dev.mjs %*
