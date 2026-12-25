@echo off
chcp 936 >nul
cd /d "%~dp0"
echo.
echo   正在生成网站，请稍等...
echo.
python build.py
if errorlevel 1 (
  echo.
  echo   [失败] 上面有报错信息，把它发给我就行。
  echo.
  pause
  exit /b 1
)
echo.
echo   生成完成，正在打开本地预览（http://127.0.0.1:8765/）
echo   不要直接双击 index.html：那样新闻详情打不开。
echo.
python preview.py
pause
