@echo off
setlocal
set "MYSQL_BASE=C:\Program Files\MySQL\MySQL Server 8.0"
"%MYSQL_BASE%\bin\mysqladmin.exe" -h 127.0.0.1 -P 3307 -u root shutdown
if errorlevel 1 (
  echo [labdb] The isolated lab MySQL instance was not reachable on port 3307.
) else (
  echo [labdb] Isolated lab MySQL stopped.
)
