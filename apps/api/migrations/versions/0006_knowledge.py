"""Keep unreviewed existing documents available but unpublished."""

from alembic import op
import sqlalchemy as sa

revision = "0006"
down_revision = "0005"


def upgrade():
    op.add_column(
        "knowledge_documents",
        sa.Column("published", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.add_column(
        "knowledge_documents",
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
    )
    op.add_column(
        "knowledge_documents", sa.Column("author", sa.Uuid(), sa.ForeignKey("users.id"))
    )
    op.add_column("knowledge_documents", sa.Column("changed", sa.DateTime()))
    op.add_column("messages", sa.Column("sources", sa.JSON()))
    op.create_index(
        "ix_knowledge_org", "knowledge_documents", ["organization_id", "published"]
    )
    if op.get_bind().dialect.name == "postgresql":
        op.execute(
            "CREATE INDEX knowledge_search ON knowledge_documents USING gin(to_tsvector('simple',title || ' ' || content))"
        )


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.drop_index("knowledge_search", table_name="knowledge_documents")
    op.drop_index("ix_knowledge_org", table_name="knowledge_documents")
    op.drop_column("messages", "sources")
    for name in ("published", "version", "author", "changed"):
        op.drop_column("knowledge_documents", name)
