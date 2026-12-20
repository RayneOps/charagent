# Security Baseline

- **Authentication**: Argon2/bcrypt password hashing, short-lived JWT access tokens, HttpOnly secure cookies.
- **Tenant Isolation**: Strict organization ID enforcement across all database queries and API endpoints.
- **Secrets Management**: Encrypted storage for credentials (Meta, Gmail, Microsoft, Paystack). No secrets committed to git.
- **AI Safety**: Grounded retrieval augmented generation with strict approval requirements for sensitive interactions (complaints, quotations).

## Actual state (audited 2026-11-24)
- Passwords: Argon2 (passlib). JWT bearer tokens (24h) stored in browser `localStorage`, **not** HttpOnly cookies. No refresh tokens, revocation, rate limiting, lockout or email verification.
- Tenant isolation: enforced by `deps.org_member` on every `/{org_id}` route. Non-members get 404, and role gates apply (viewer read-only, owner-only billing). Covered by `tests/test_tenant_isolation.py` and the E2E suite.
- Approvals: pricing, complaints, human requests and unclassifiable messages always need approval. Other replies need it unless autonomy is `auto`. Unapproved messages cannot be dispatched.
- Outbound: no live sender exists. `OUTBOUND_MODE` accepts only `disabled` or `mock`.
- Credential encryption: **not implemented** (`ENCRYPTION_KEY` is unused). No channel credentials are stored yet.
- CORS: explicit origin allow-list. Production startup refuses insecure defaults.
