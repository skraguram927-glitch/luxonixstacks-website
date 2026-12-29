# Luxonixstacks Database

Separate MySQL database for the backend.

## Create the database

Use a managed MySQL service such as Railway, Aiven, PlanetScale, or a MySQL server on a VPS. Create a database named `luxonixstacks`.

## Load the schema

### Option A — Node loader (no MySQL client needed)

From the project root, run `npm install` once, then set the database variables and run the loader.

Windows PowerShell:

```powershell
$env:DB_HOST="YOUR_DB_HOST"
$env:DB_PORT="3306"
$env:DB_USER="YOUR_DB_USER"
$env:DB_PASSWORD="YOUR_DB_PASSWORD"
$env:DB_NAME="luxonixstacks"
node database/load-schema.js
```

macOS/Linux:

```bash
DB_HOST=YOUR_DB_HOST DB_PORT=3306 DB_USER=YOUR_DB_USER DB_PASSWORD=YOUR_DB_PASSWORD DB_NAME=luxonixstacks node database/load-schema.js
```

### Option B — MySQL client

```bash
mysql -h YOUR_DB_HOST -P 3306 -u YOUR_DB_USER -p YOUR_DB_NAME < database/schema.sql
```

## Backend settings

Set these on the backend service:

```text
DB_CLIENT=mysql
DB_HOST=your-db-host
DB_PORT=3306
DB_USER=your-db-user
DB_PASSWORD=your-db-password
DB_NAME=luxonixstacks
```

The backend creates missing tables automatically on startup, but running `schema.sql` first is recommended.
