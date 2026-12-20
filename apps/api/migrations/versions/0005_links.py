"""One-time account and membership links."""

from alembic import op
import sqlalchemy as sa

revision = "0005"
down_revision = "0004"


def upgrade():
    op.create_table(
        "account_links",
        sa.Column("digest", sa.String(64), primary_key=True),
        sa.Column("purpose", sa.String(16), nullable=False),
        sa.Column("email", sa.String(), nullable=False, index=True),
        sa.Column("org", sa.Uuid(), sa.ForeignKey("organizations.id")),
        sa.Column("issuer", sa.Uuid(), sa.ForeignKey("users.id")),
        sa.Column("role", sa.String(16)),
        sa.Column("expires", sa.DateTime(), nullable=False),
    )


def downgrade():
    op.drop_table("account_links")
