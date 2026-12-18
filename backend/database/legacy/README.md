# Legacy migration archive

Migration files from the original EventCert schema are preserved here unchanged for reference. The normal `php artisan migrate` path now builds the EventCert 2.0 PostgreSQL schema from an empty database. The old migrations are not loaded automatically because they create tables such as `users` and `events` with incompatible legacy columns.

Legacy controllers, models, routes, and migrations remain in the repository as reference material. They have not been adapted to the new schema in this phase, so the unversioned legacy API routes are not considered operational against the EventCert 2.0 database.
