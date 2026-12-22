# PHP REST endpoint

`store_hash2.php` receives a JSON batch of records from the Node.js back end (POST body) and saves them in MySQL.

- **PDO with prepared statements** (no SQL injection), errors as exceptions.
- Checks the JSON and answers with HTTP status codes (400 for a bad payload).
- The database host, name and login come from environment variables (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`).

It replaced older `mysqli` endpoints that built SQL text from the values.
