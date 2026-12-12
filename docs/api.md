# Gym Membership API Contract

## Error format (all endpoints)

All validation and client/server errors follow NestJS's consistent JSON error format:

```json
{
  "statusCode": 400,
  "message": ["priceCents must not be less than 0"],
  "error": "Bad Request"
}
```

## Endpoints

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | public | `{ name, email, password }` (multipart optional `photo`) | `201 { user, accessToken }` | `400, 409` |
| POST | `/auth/login` | public | `{ email, password }` | `200 { accessToken }` | `400, 401` |
| GET | `/plans` | public / logged in | - (query: `?activeOnly=true`) | `200 Plan[]` | - |
| GET | `/plans/:id` | public / logged in | - | `200 Plan` | `404` |
| POST | `/plans` | staff, admin | `{ name, description, priceCents, durationDays, active? }` | `201 Plan` | `400, 401, 403` |
| PATCH | `/plans/:id` | staff, admin | `{ name?, description?, priceCents?, durationDays?, active? }` | `200 Plan` | `400, 401, 403, 404` |
| DELETE | `/plans/:id` | staff, admin | - | `204` | `400, 401, 403, 404` |
| GET | `/memberships` | member (own), staff, admin | - (query: `?status=PENDING\|ACTIVE\|CANCELLED`) | `200 Membership[]` | `401` |
| GET | `/memberships/:id` | owner, staff, admin | - | `200 Membership` | `401, 403, 404` |
| POST | `/memberships` | member | `{ planId }` | `201 Membership` | `400, 401, 404` |
| PATCH | `/memberships/:id/confirm` | staff, admin | `{ paymentMethod }` (`CASH`, `CARD`, `BANK_TRANSFER`) | `200 Membership` | `400, 401, 403, 404` |
| DELETE | `/memberships/:id` | owner (PENDING only), staff, admin | - | `204` | `400, 401, 403, 404` |
| GET | `/classes` | public / logged in | - (query: `?search=&categoryId=&tagId=&from=&to=&page=1&limit=10`) | `200 { data: GymClass[], total, page, limit }` | `400` |
| GET | `/classes/:id` | public / logged in | - | `200 GymClass` | `404` |
| POST | `/classes` | staff, admin | `{ title, description, startsAt, durationMinutes, capacity, categoryId, coachId, tagIds? }` | `201 GymClass` | `400, 401, 403, 404` |
| PATCH | `/classes/:id` | staff, admin | `{ title?, description?, startsAt?, durationMinutes?, capacity?, categoryId?, status? }` | `200 GymClass` | `400, 401, 403, 404` |
| DELETE | `/classes/:id` | staff, admin | - | `204` | `400, 401, 403, 404` |
| GET | `/bookings` | member (own), staff, admin | - (query: `?filter=upcoming\|past&page=1&limit=10`) | `200 { data: Booking[], total, page, limit }` | `401` |
| GET | `/bookings/:id` | owner, staff, admin | - | `200 Booking` | `401, 404` |
| POST | `/bookings` | member | `{ classId }` | `201 Booking` | `400, 401, 404` |
| DELETE | `/bookings/:id` | owner, staff, admin | - | `204` | `400, 401, 404` |
| GET | `/categories` | public / logged in | - | `200 Category[]` (tree) | - |
| POST | `/categories` | staff, admin | `{ name, parentId?, active? }` | `201 Category` | `400, 401, 403` |
| PATCH | `/categories/:id` | staff, admin | `{ name?, parentId?, active? }` | `200 Category` | `400, 401, 403, 404` |
| DELETE | `/categories/:id` | staff, admin | - | `204` | `400, 401, 403, 404` |
| GET | `/tags` | public / logged in | - | `200 Tag[]` (tree) | - |
| POST | `/tags` | staff, admin | `{ name, parentId?, active? }` | `201 Tag` | `400, 401, 403` |
| PATCH | `/tags/:id` | staff, admin | `{ name?, parentId?, active? }` | `200 Tag` | `400, 401, 403, 404` |
| DELETE | `/tags/:id` | staff, admin | - | `204` | `400, 401, 403, 404` |
| GET | `/users` | staff, admin | - (query: `?search=&page=1&limit=10`) | `200 { data: User[], total }` | `401, 403` |
| GET | `/users/:id/photo` | owner, staff, admin | - | `200 (image binary)` | `401, 404` |
| DELETE | `/users/:id` | admin | - | `204` | `401, 403, 404` |
| GET | `/users/:id/notes` | staff, admin | - | `200 Note[]` | `401, 403, 404` |
| POST | `/users/:id/notes` | staff, admin | `{ body }` | `201 Note` | `400, 401, 403, 404` |
| PATCH | `/users/:id/notes/:noteId/hide` | staff, admin | - | `200 Note` | `401, 403, 404` |
| GET | `/activity-logs` | staff, admin | - (query: `?entityType=&userId=&page=1&limit=20`) | `200 { data: ActivityLog[], total }` | `401, 403` |

## Notes for M2 vs M3

- In **M2** (before JWT authentication and role guards are added in M3), endpoints that require a logged-in member (`POST /memberships`, `POST /bookings`, `GET /bookings`) accept `userId` in the request body or query string for testing.
- In **M3**, `userId` is removed from request bodies and read directly from the verified JWT payload (`req.user.id`).