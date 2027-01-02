# Fraud Guard Detection

Java 25 / Spring Boot 4 and React / Vite / TypeScript share a contract in this monorepo. The public landing page and local sample review work with the frontend alone. Visit [/status](http://localhost:5173/status) to check backend connectivity. Business endpoints are pending review.

- Start with [AGENTS.md](AGENTS.md).
- Shared project context: [fraud-guard-detection-context](https://github.com/lhducc/fraud-guard-detection-context).
- Authoritative API contract: [api/openapi.yaml](api/openapi.yaml).

Work must use a task branch and a pull request. See the shared workflow before making changes.

## Local development

Install Docker with Compose, JDK 25, Node 22.15+ and pnpm 10.28.2. Use the Maven Wrapper from backend/. On Windows replace `./mvnw` with `.\mvnw.cmd`. Set JAVA_HOME to the JDK 25 folder for that terminal.

From the repository root, start PostgreSQL on 127.0.0.1 port 5433.

```sh
docker compose -f infra/compose.yaml up -d --wait
```

Defaults are for local development only. For overrides copy .env.example to .env and use `docker compose --env-file .env -f infra/compose.yaml up -d --wait`. The local Spring profile reads ../.env from backend/. PostgreSQL initializes credentials on first volume creation.

In another terminal from backend/ run

```sh
./mvnw spring-boot:run "-Dspring-boot.run.profiles=local"
```

From frontend/ run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the local app](http://localhost:5173). Vite proxies /api and /actuator/health to localhost:8080. Only health is public. For a separate deployment configure a same-origin reverse proxy or set VITE_API_URL to the backend origin with the appropriate server access policy. Use `pnpm storybook` for [component previews](http://localhost:6006).

Stop the dev servers with Ctrl+C. Run `docker compose -f infra/compose.yaml down` at the root to stop PostgreSQL and retain data.

## Checks

- Backend runs `./mvnw verify` including architecture checks, formatting and a temporary PostgreSQL container. Run `./mvnw spotless:apply` to format.
- Frontend runs `pnpm build`, `pnpm lint`, `pnpm exec prettier --check src`, `pnpm test` and `pnpm build-storybook`.
- Maven and frontend builds regenerate API bindings from the same YAML. Use `pnpm api:generate` for editor types after checkout. No business operations are defined yet.
