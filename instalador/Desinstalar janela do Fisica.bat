@echo off
set "DESTINO=%APPDATA%\Adobe\CEP\extensions\com.mesmo.fisica"
if exist "%DESTINO%" rmdir /s /q "%DESTINO%"
echo Mesmo Fisica removido.
echo O modo de desenvolvedor do CEP continua ligado. Para desligar, rode:
echo reg delete HKCU\Software\Adobe\CSXS.11 /v PlayerDebugMode /f
echo reg delete HKCU\Software\Adobe\CSXS.12 /v PlayerDebugMode /f
pause
