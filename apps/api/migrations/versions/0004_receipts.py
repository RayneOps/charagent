"""Encrypted provider receipts, isolated links and subscription attempts."""

from alembic import op
import sqlalchemy as sa

revision = "0004"
down_revision = "0003"


def upgrade():
    op.create_table(
        "receipts",
        sa.Column("key", sa.String(64), primary_key=True),
        sa.Column("source", sa.String(24), nullable=False),
        sa.Column("payload", sa.Text(), nullable=False),
        sa.Column("status", sa.String(24), nullable=False, index=True),
        sa.Column("received", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "channels",
        sa.Column(
            "org", sa.Uuid(), sa.ForeignKey("organizations.id"), primary_key=True
        ),
        sa.Column("phone", sa.String(40), nullable=False, unique=True),
        sa.Column("account", sa.String(40), nullable=False),
        sa.Column("token", sa.Text(), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
    )
    op.create_table(
        "checkouts",
        sa.Column("reference", sa.String(64), primary_key=True),
        sa.Column(
            "org",
            sa.Uuid(),
            sa.ForeignKey("organizations.id"),
            nullable=False,
            index=True,
        ),
        sa.Column("email", sa.String(), nullable=False),
        sa.Column("plan", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("created", sa.DateTime(), nullable=False),
    )


def downgrade():
    for table in ("checkouts", "channels", "receipts"):
        op.drop_table(table)
