@echo off
setlocal
rem Starts the isolated lab MySQL instance on 127.0.0.1:3307.
rem It uses the MySQL 8 binaries already installed on this machine, with its own
rem data directory under database\.labdb. Your MYSQL80 service is not touched.
set "MYSQL_BASE=C:\Program Files\MySQL\MySQL Server 8.0"
set "LABDB=%~dp0.labdb"

if not exist "%LABDB%\data" (
  echo [labdb] Missing "%LABDB%\data".
  echo [labdb] Restore the isolated data directory or run the one-time init documented in database\README.md.
  exit /b 1
)

start "Security Lab MySQL (port 3307)" /min "%MYSQL_BASE%\bin\mysqld.exe" ^
  --no-defaults ^
  --basedir="%MYSQL_BASE%" ^
  --datadir="%LABDB%\data" ^
  --port=3307 ^
  --bind-address=127.0.0.1 ^
  --mysqlx=0 ^
  --pid-file="%LABDB%\mysqld.pid" ^
  --log-error="%LABDB%\mysqld.log"

echo [labdb] MySQL starting on 127.0.0.1:3307. Log: %LABDB%\mysqld.log
echo [labdb] Check with: "%MYSQL_BASE%\bin\mysqladmin.exe" -h 127.0.0.1 -P 3307 -u root ping
