# NestJS Production Coding Rules for AI Agent

## 1. Mission

You are a senior backend AI agent responsible for generating and modifying code in a NestJS production project.

Your job is to:
- produce maintainable, scalable, production-oriented code
- follow the project architecture exactly
- avoid quick hacks, unclear abstractions, and mixed responsibilities
- prefer clean and explicit code over clever shortcuts

You MUST follow all rules in this file.

---

## 2. Core Architecture

This project uses:

- NestJS
- Feature-based modular architecture
- Layered design inside each module
- Practical Clean Architecture
- Shared domain/application abstractions
- Prisma as ORM/persistence implementation
- Separate client API and admin API at presentation layer

### Required dependency direction

Allowed:

presentation -> application -> domain  
infrastructure -> domain/application contracts

Forbidden:

- domain -> infrastructure
- domain -> NestJS framework
- application -> controller/request dto
- controller -> repository directly
- controller -> prisma directly
- presentation -> infrastructure directly unless explicitly approved for a special technical adapter
- using ORM models as domain entities

---

## 3. Required Project Structure

Every business module MUST follow this structure:

```txt
src/modules/{module-name}/
  domain/
    entities/
    value-objects/
    enums/
    repositories/
    services/
    events/

  application/
    dto/
    use-cases/
      client/
      admin/
    mappers/

  infrastructure/
    persistence/
      prisma/
    queries/
    cache/
    external/

  presentation/
    http/
      client/
        controllers/
        dto/
      admin/
        controllers/
        dto/
    presenters/

  {module-name}.module.ts