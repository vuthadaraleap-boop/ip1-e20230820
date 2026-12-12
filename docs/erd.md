# Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Membership : has
    User ||--o{ Booking : makes
    User ||--o{ GymClass : coaches
    User ||--o{ Note : "about (member)"
    User ||--o{ Note : "writes (author)"
    User ||--o{ ActivityLog : performs

    Plan ||--o{ Membership : defines

    Category ||--o{ Category : "parent of"
    Category ||--o{ GymClass : categorizes

    GymClass ||--o{ Booking : receives
    GymClass ||--o{ ClassTag : has
    Tag ||--o{ Tag : "parent of"
    Tag ||--o{ ClassTag : labels

    User {
        int id PK
        string name
        string email UK
        string passwordHash
        enum role "MEMBER | STAFF | ADMIN"
        string profilePhotoPath
        datetime createdAt
    }

    Plan {
        int id PK
        string name
        string description
        int priceCents
        int durationDays
        boolean active
        datetime createdAt
    }

    Membership {
        int id PK
        int userId FK
        int planId FK
        enum status "PENDING | ACTIVE | CANCELLED"
        int priceCents
        int durationDays
        datetime startDate
        datetime endDate
        datetime paidAt
        enum paymentMethod "CASH | CARD | BANK_TRANSFER"
        datetime createdAt
    }

    Category {
        int id PK
        string name
        int parentId FK
        boolean active
    }

    Tag {
        int id PK
        string name
        int parentId FK
        boolean active
    }

    GymClass {
        int id PK
        string title
        string description
        datetime startsAt
        int durationMinutes
        int capacity
        enum status "SCHEDULED | CANCELLED"
        int categoryId FK
        int coachId FK
        datetime createdAt
    }

    ClassTag {
        int classId PK, FK
        int tagId PK, FK
    }

    Booking {
        int id PK
        int classId FK
        int userId FK
        enum status "BOOKED | CANCELLED"
        datetime createdAt
        datetime cancelledAt
    }

    Note {
        int id PK
        int memberId FK
        int authorId FK
        string body
        datetime createdAt
        datetime hiddenAt
    }

    ActivityLog {
        int id PK
        int userId FK
        string action
        string entityType
        int entityId
        json oldValue
        json newValue
        datetime createdAt
    }
```

## Key Constraints & Relations

- **User → Membership (1-N):** A member can have multiple memberships over time; each membership snapshots `priceCents` and `durationDays` from its `Plan`.
- **Plan → Membership (1-N):** One plan can be used by many memberships; plans with existing memberships cannot be hard-deleted.
- **GymClass ↔ Tag (N-N via `ClassTag`):** Composite primary key `(classId, tagId)` prevents duplicate tags on the same class.
- **GymClass → Booking (1-N) & User → Booking (1-N):** Unique constraint on `(classId, userId)` ensures a member cannot hold duplicate active bookings for the same class.
- **Category & Tag self-references (1-N):** Optional `parentId` supports hierarchical trees.