"""Live threads have phone IDs. Existing simulations never acquire one."""

from alembic import op
import sqlalchemy as sa

revision = "0007"
down_revision = "0006"


def upgrade():
    for field in [
        sa.Column("phone_id", sa.String(40)),
        sa.Column("details", sa.JSON()),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("last_inbound", sa.DateTime()),
        sa.Column("opted_out", sa.Boolean(), nullable=False, server_default=sa.false()),
    ]:
        op.add_column("conversations", field)
    for field in [
        sa.Column("provider_id", sa.String(), unique=True),
        sa.Column("intent", sa.String(), unique=True),
        sa.Column("evidence", sa.JSON()),
    ]:
        op.add_column("messages", field)
    op.create_index("ix_dispatch", "messages", ["delivery_status", "created_at"])


def downgrade():
    op.drop_index("ix_dispatch", table_name="messages")
    for field in ("provider_id", "intent", "evidence"):
        op.drop_column("messages", field)
    for field in ("phone_id", "details", "version", "last_inbound", "opted_out"):
        op.drop_column("conversations", field)
