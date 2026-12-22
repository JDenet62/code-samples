# JDMaps web map (selected modules)

Parts of an in-house web map (JavaScript, Leaflet) that 5 to 7 staff of a nonprofit used to plan driving routes to
more than 10,000 member addresses. It replaced Microsoft Streets & Trips and kept the member data in house.
The full application is about 10,000 lines; these files show the main techniques.

| File | What it shows |
|---|---|
| `StringMatchByPercentage.js` | Fuzzy name matching: a percentage score from SOUNDEX codes and substring rules, with sound-alike vowel normalization. Finds a member when a name is spelled differently. |
| `GeoUtils.js` | Map layers and geometry helpers: county and diocese areas and their colouring on Leaflet layers. |
| `Routes.js` | Routes between stops through the **Geoapify Routing REST API** (`fetch`, JSON, error handling). |
| `RepositoryManager.js` | Offline-first data: a local **PouchDB** store that syncs with a **CouchDB** server; AES encryption of stored settings (CryptoJS). |
| `nginx/nginx.conf`, `nginx/Dockerfile` | **Nginx in Docker** as reverse proxy: **load balancing** over 4 map-tile servers, a proxy to CouchDB, CORS headers. |

Built with webpack and Babel (production bundles) and gulp (CSS). The server addresses in `nginx.conf` are examples
(192.0.2.x); the CouchDB address and login are set at deploy time (`gVars.utils.CouchDBUrl`), never in the code.
These modules use the app's shared globals (`gVars`), so they are for reading, not for running alone.
