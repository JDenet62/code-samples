# PyBDialerParser

A Python tool (2025) that connected a cloud auto-dialer, **BatchDialer**, to a nonprofit's in-house scheduling system.
Callers phoned members through BatchDialer; this tool brought the results back into the scheduling database,
so nobody had to type them in again.

## What it does

1. **Reads the BatchDialer REST API** (`BatchDialerAPI.py`): campaigns, agents, calling lists and the call records
   (CDRs) for a day, page by page, with the API key in the request header. Counts each call result (disposition).
2. **Reads each team's call report** (CSV) from a shared folder and turns it into a formatted Excel workbook
   (`UpdateAttempts.py`, `UsefulExcelFunctions.py`: pandas, openpyxl, conditional formatting, print setup).
3. **Matches each call to the member record** by phone number and **writes the call attempt and the caller's notes**
   into Microsoft SQL Server (`DataBaseComms.py`, pyodbc, parameterized queries). Each finished row gets a green check mark.
4. **Prints a PDF follow-up memo** for results the schedulers must act on (`PDFMemo.py`, ReportLab). It reads the
   member record from the scheduling application's **PHP REST endpoint** (`PHPposting.py`) and checks that the
   printer queue is not stuck before it prints.
5. Archives each processed report.

The organization later stopped the paid dialer service because of its cost, and the tool was retired with it.

## Run it

```
pip install -r requirements.txt
set BATCHDIALER_API_KEY=...
set SCHED_DB_CONN=DSN=...;Database=...;UID=...;PWD=...
set SCHED_API_BASE=http://server/scheduling/rest
set REPORTS_ROOT=\\server\scheduling\BatchdialerReports
python UpdateAttempts.py
```

`explore_api.py` lists the account's campaigns and calling lists (a quick API check).
Windows only (printing uses pywin32).

## Notes

This is a cleaned copy for showing the work: keys, passwords, server addresses and member data were taken out,
and the SQL now uses query parameters instead of text built from the values. It cannot run without the
organization's database and dialer account.
