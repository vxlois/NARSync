# API

Base URL: `http://localhost:5000/api`

The API is a placeholder for the future PostgreSQL-backed implementation. Only
health and metadata endpoints exist today.

## Endpoints

### `GET /api/health`

Returns service health information.

```json
{
  "status": "ok",
  "service": "narsync-api",
  "timestamp": "2026-12-16T00:00:00.000Z",
  "uptime": 12.34
}
```

### `GET /api`

Returns API metadata.

```json
{
  "name": "NARSync API",
  "version": "1.0.0",
  "status": "ok",
  "message": "API routes will be added as the PostgreSQL integration is implemented."
}
```

## Errors

Unmatched routes and thrown errors are returned as JSON:

```json
{
  "error": {
    "status": 404,
    "message": "Route not found: GET /api/unknown"
  }
}
```

In development, the response also includes a `stack` field.

## Future resources

The student and dashboard screens currently use local sample data services. When
the database is implemented, API resources are expected to cover authentication,
students, groups, schedules, locations, attendance records, reports, and settings.
