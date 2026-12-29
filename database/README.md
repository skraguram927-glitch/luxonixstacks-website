# Luxonixstacks Database

Separate MySQL database for the backend.

## Create the database

Use a managed MySQL service such as Railway, Aiven, PlanetScale, or a MySQL server on a VPS. Create a database named `luxonixstacks`.

## Load the schema

Run `database/schema.sql` in the MySQL database:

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
