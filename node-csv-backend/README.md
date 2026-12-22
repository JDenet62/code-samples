# Node.js data back end (selected modules)

The Node.js side of the web map above: it prepares the member data for the map. It reads the scheduling system's
CSV exports, checks them, finds the map position of each address, and stores the results through PHP REST endpoints.

| File | What it shows |
|---|---|
| `ReadCSVfileInChunks.js` | Reading large CSV files in chunks of 10,000 rows (PapaParse) instead of all at once. |
| `CheckDataIntegrity.js` | Checks before loading: headers, missing values, duplicates, record counts, with fast record hashing to compare files. |
| `API_Interfaces.js` | REST API clients: **US Census geocoder** (single and **batch** upload with `form-data`), **Geoapify** geocoding, and the in-house PHP API (`node-fetch`, JSON, retries and rate limits). |
| `FileUtils.js`, `DataUtils.js` | File and data helpers. |
| `SendEmailReport.js` | A run report by email (nodemailer). |

All keys, logins and server addresses come from environment variables (dotenv); see `.env.example`.
