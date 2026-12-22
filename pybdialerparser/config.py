"""Settings come from environment variables, so no key or password is kept in the code."""
import os

BATCHDIALER_API_KEY = os.environ.get("BATCHDIALER_API_KEY", "")
# ODBC connection string for the scheduling database (Microsoft SQL Server),
# e.g. "DSN=SchedulingDB;Database=Scheduling;UID=...;PWD=..."
SCHED_DB_CONN = os.environ.get("SCHED_DB_CONN", "")
# Base URL of the scheduling application's PHP REST endpoints
SCHED_API_BASE = os.environ.get("SCHED_API_BASE", "http://localhost/scheduling/rest")
# Folder that holds one sub-folder per calling team (Team6, Team8, ...) with the BatchDialer report CSV files
REPORTS_ROOT = os.environ.get("REPORTS_ROOT", "reports")
TEAMS = [int(t) for t in os.environ.get("TEAMS", "6,8").split(",")]
