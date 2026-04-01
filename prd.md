# PRD: NestJS Production-Ready Backend Architecture

## 1. Overview

### 1.1 Purpose

This document defines a **production-grade architecture and folder structure** for building scalable, maintainable NestJS backend systems.

It serves as:

* A **blueprint for project initialization**
* A **standard guideline for team development**
* A **reference for code organization and responsibilities**

---

### 1.2 Goals

* Clear separation of concerns (Clean Architecture - practical)
* Feature-based modular design (NestJS best practice)
* Scalable for large teams and long-term maintenance
* Avoid over-engineering (no unnecessary CQRS/microservices early)
* Easy onboarding for new developers

---

### 1.3 Non-Goals

* Not targeting microservices architecture from day 1
* Not enforcing strict academic DDD/CQRS everywhere
* Not including AI-specific architecture

---

## 2. Architecture Principles

### 2.1 Core Principles

1. **Feature-first organization**
2. **Layered separation inside each module**
3. **Dependency direction:**

   ```
   presentation → application → domain
   infrastructure → implements domain/application contracts
   ```

---

### 2.2 Layer Responsibilities

| Layer          | Responsibility                  |
| -------------- | ------------------------------- |
| domain         | Business logic, entities, rules |
| application    | Use cases, orchestration        |
| infrastructure | DB, external services           |
| presentation   | HTTP/API layer                  |

---

## 3. High-Level Project Structure

```bash
src/
  main.ts
  app.module.ts

  modules/
  shared/
  common/
  config/
  database/
  integrations/
  jobs/
  test/
```

---

## 4. Detailed Folder Structure

### 4.1 Root Structure

```bash
src/
  main.ts
  app.module.ts

  modules/
    auth/
    users/
    roles/
    permissions/
    files/
    notifications/

  shared/
  common/
  config/
  database/
  integrations/
  jobs/
  test/
```

---

## 5. Module Structure (Standard Template)

Each module MUST follow this structure:

```bash
modules/{module-name}/
  domain/
  application/
  infrastructure/
  presentation/
  {module}.module.ts
```

---

## 6. Domain Layer

### 6.1 Purpose

Contains pure business logic. No framework dependency.

### 6.2 Structure

```bash
domain/
  entities/
  value-objects/
  enums/
  repositories/
  services/
  events/
```

---

### 6.3 Rules

* ❌ No NestJS decorators
* ❌ No ORM/DB code
* ❌ No HTTP concepts
* ✅ Pure TypeScript logic

---

### 6.4 Example

```ts
export class User {
  constructor(
    public readonly id: string,
    public email: string,
    public isActive: boolean,
  ) {}

  activate() {
    this.isActive = true;
  }
}
```

---

## 7. Application Layer

### 7.1 Purpose

Handles use cases and business workflows.

### 7.2 Structure

```bash
application/
  dto/
  use-cases/
  mappers/
```

---

### 7.3 Responsibilities

* Coordinate domain objects
* Call repositories
* Execute business flows

---

### 7.4 Example

```ts
export class CreateUserUseCase {
  constructor(private readonly repo: UserRepository) {}

  async execute(input: CreateUserInput) {
    const user = new User(uuid(), input.email, false);
    await this.repo.save(user);
    return user;
  }
}
```

---

## 8. Infrastructure Layer

### 8.1 Purpose

Implements external systems and technical details.

### 8.2 Structure

```bash
infrastructure/
  persistence/
    prisma/
    typeorm/
  cache/
  queue/
  external/
```

---

### 8.3 Responsibilities

* Database implementation
* Redis/cache
* Queue processing
* External APIs

---

### 8.4 Example

```ts
export class PrismaUserRepository implements UserRepository {
  async save(user: User) {
    return prisma.user.create({ data: user });
  }
}
```

---

## 9. Presentation Layer

### 9.1 Purpose

Expose API endpoints.

### 9.2 Structure

```bash
presentation/
  http/
    controllers/
    dto/
  presenters/
```

---

### 9.3 Responsibilities

* Handle HTTP request/response
* Validate input
* Call use cases

---

### 9.4 Example

```ts
@Controller('users')
export class UsersController {
  constructor(private readonly useCase: CreateUserUseCase) {}

  @Post()
  async create(@Body() body: CreateUserRequest) {
    return this.useCase.execute(body);
  }
}
```

---

## 10. Shared Layer

### 10.1 Purpose

Reusable core abstractions

### 10.2 Structure

```bash
shared/
  domain/
  application/
  infrastructure/
```

---

### 10.3 Examples

* BaseEntity
* DomainError
* Pagination
* UnitOfWork interface

---

## 11. Common Layer

### 11.1 Purpose

Technical cross-cutting concerns

### 11.2 Structure

```bash
common/
  decorators/
  guards/
  filters/
  interceptors/
  pipes/
  middleware/
  utils/
```

---

### 11.3 Examples

* AuthGuard
* ExceptionFilter
* LoggingInterceptor
* RequestIdMiddleware

---

## 12. Config Layer

```bash
config/
  app.config.ts
  database.config.ts
  auth.config.ts
  storage.config.ts
  validation.ts
```

---

### Rules

* No direct `process.env` usage outside config
* Centralized configuration loading

---

## 13. Database Layer

```bash
database/
  migrations/
  seeds/
  factories/
```

---

## 14. Integrations Layer

```bash
integrations/
  email/
  sms/
  storage/
  payment/
```

---

## 15. Jobs / Background Processing

```bash
jobs/
  processors/
  schedulers/
```

---

## 16. Testing Structure

```bash
test/
  unit/
  integration/
  e2e/
  fixtures/
```

---

## 17. Coding Rules

### 17.1 DO

* Use **use-case per action**
* Keep controllers thin
* Keep domain pure
* Inject via interfaces

---

### 17.2 DON'T

* Put business logic in controllers
* Use ORM entities as domain models
* Mix layers
* Create generic base repositories too early

---

## 18. Naming Conventions

| Type       | Format                    |
| ---------- | ------------------------- |
| Use case   | `create-user.use-case.ts` |
| Controller | `users.controller.ts`     |
| Entity     | `user.entity.ts`          |
| Repository | `user.repository.ts`      |
| DTO        | `create-user.request.ts`  |

---

## 19. Dependency Rules

Allowed:

```
presentation → application → domain
infrastructure → domain/application
```

Forbidden:

* domain → infrastructure
* application → controller
* controller → repository directly

---

## 20. Example Module Tree

```bash
modules/users/
  domain/
    entities/user.entity.ts
    repositories/user.repository.ts

  application/
    use-cases/create-user.use-case.ts

  infrastructure/
    persistence/prisma-user.repository.ts

  presentation/
    http/controllers/users.controller.ts

  users.module.ts
```

---

## 21. Development Workflow

1. Define use case
2. Create domain model
3. Implement use case
4. Implement repository
5. Expose API via controller
6. Add tests

---

## 22. Production Checklist

* [ ] Validation pipe enabled
* [ ] Global exception filter
* [ ] Logging interceptor
* [ ] Environment config validated
* [ ] Database migration ready
* [ ] Health check endpoint
* [ ] Rate limiting
* [ ] Authentication implemented

---

## 23. Tech Stack Recommendation

* NestJS
* PostgreSQL
* Prisma ORM
* Redis
* BullMQ
* Docker

---

## 24. Final Notes

This architecture is:

* ✅ Scalable
* ✅ Maintainable
* ✅ Team-friendly
* ✅ Production-ready

It avoids:

* Over-engineering
* Boilerplate bloat
* Tight coupling

---

## 25. Conclusion

This PRD defines a **balanced architecture between Clean Architecture and real-world practicality**.

It is recommended as the default structure for:

* SaaS backend
* enterprise API
* internal systems

---

END OF DOCUMENT
