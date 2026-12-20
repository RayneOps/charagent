# CharAgent by RayneOps

Mobile-first WhatsApp sales inbox for service businesses. Private evaluation build. Use synthetic data only. No live pilot or commercial launch approval.

With Docker Desktop running, start the isolated development stack from this directory.

```sh
docker compose --env-file .env.example up --build -d
```

Open [the sample](http://localhost:3001/sample) or [create a workspace](http://localhost:3001/signup). The example uses development defaults. For persistent use follow [environment setup](docs/ENV_SETUP.md) before first initialization. Never reuse sample database credentials for a real deployment.

- [Release journal](docs/RELEASE_STATUS.md)
- [Verification and staging](docs/ACCEPTANCE.md)
- [Architecture](docs/architecture/overview.md)
- [Backup and deployment](docs/deployment/production.md)
- [Pilot measurement](docs/PILOT.md)
- [Data handling](docs/security/data-handling.md)
