# Contributing to Find Your King

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## Development Setup

1. **Fork and Clone**
   ```bash
   git clone https://github.com/yourusername/find-your-king.git
   cd find-your-king
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set Up Environment**
   ```bash
   cp .env.example .env.local
   # Fill in your credentials
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

## Code Standards

### TypeScript
- **Strict mode** enabled
- All code must pass `npm run type-check`
- Use proper types, avoid `any` except when necessary

### Code Style
- **Prettier** for formatting
- **ESLint** for linting
- Run `npm run format` before committing

### Testing
- Write tests for new features
- Maintain 80%+ coverage on critical paths
- All tests must pass before PR

## Git Workflow

1. **Create a Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**
   - Write clean, documented code
   - Follow existing patterns
   - Add tests

3. **Commit**
   ```bash
   git commit -m "feat: add new feature"
   ```
   
   **Commit Message Format:**
   - `feat:` New feature
   - `fix:` Bug fix
   - `docs:` Documentation
   - `style:` Formatting
   - `refactor:` Code refactoring
   - `test:` Adding tests
   - `chore:` Maintenance

4. **Push and Create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

## Pull Request Guidelines

- **Clear Title** - Describe what the PR does
- **Description** - Explain the changes and why
- **Tests** - Include test coverage
- **Screenshots** - For UI changes
- **Breaking Changes** - Clearly mark any breaking changes

## Code Review Process

1. Automated checks must pass (CI/CD)
2. At least one approval required
3. All conversations resolved
4. Up-to-date with main branch

## Project Structure

Follow the established pattern:
```
lib/
├── features/     # Feature modules
├── monitoring/   # Observability
├── security/     # Security layers
└── cache/        # Performance
```

## Adding New Features

1. **Plan** - Discuss in issue first
2. **Implement** - Follow existing patterns
3. **Test** - Unit, integration, E2E
4. **Document** - Update docs
5. **PR** - Submit for review

## Questions?

- Open an issue for discussion
- Check existing issues first
- Be respectful and constructive

Thank you for contributing! 🎉
