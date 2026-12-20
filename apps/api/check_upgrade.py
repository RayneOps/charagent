import subprocess as sp, os, secrets, time, sys, uuid

password = secrets.token_urlsafe(32)
os.environ["POSTGRES_PASSWORD"] = password


def run(*a):
    return sp.check_output(a, text=True).strip()


cid = run(
    "docker",
    "run",
    "--rm",
    "-d",
    "-e",
    "POSTGRES_PASSWORD",
    "-p",
    "127.0.0.1::5432",
    "postgres:16-alpine",
)
try:
    port = run("docker", "port", cid, "5432").split(":")[-1]
    os.environ["DATABASE_URL"] = (
        f"postgresql+psycopg2://postgres:{password}@127.0.0.1:{port}/postgres"
    )
    import sqlalchemy as sa

    engine = sa.create_engine(os.environ["DATABASE_URL"])
    for i in range(60):
        try:
            with engine.connect() as c:
                break
        except sa.exc.OperationalError:
            time.sleep(1)

    def upgrade(rev):
        sp.run([sys.executable, "-m", "alembic", "upgrade", rev], check=True)

    upgrade("0002")
    with engine.begin() as c:
        c.execute(
            sa.text(
                "insert into users(id,email,hashed_password) values (:u,'user@example.org','fixture')"
            ),
            dict(u=uuid.uuid4()),
        )
        org = uuid.uuid4()
        c.execute(
            sa.text(
                "insert into organizations(id,name,slug) values (:o,'Test','test')"
            ),
            dict(o=org),
        )
        c.execute(
            sa.text(
                "insert into knowledge_documents(id,organization_id,title,content,file_type) values (:i,:o,'FAQ','text','text')"
            ),
            dict(o=org, i=uuid.uuid4()),
        )
    upgrade("head")
    with engine.begin() as c:
        for t in ["users", "knowledge_documents"]:
            assert c.scalar(sa.text("select count(*) from " + t)) == 1
        assert c.scalar(sa.text("select count(*) from deals")) == 0
    print("Populated migration OK")
    archive = sp.check_output(
        ["docker", "exec", cid, "pg_dump", "-Fc", "-U", "postgres", "postgres"]
    )
    run("docker", "exec", cid, "createdb", "-U", "postgres", "isolated_restore")
    sp.run(
        [
            "docker",
            "exec",
            "-i",
            cid,
            "pg_restore",
            "-U",
            "postgres",
            "--exit-on-error",
            "-d",
            "isolated_restore",
        ],
        input=archive,
        check=True,
    )
    assert (
        run(
            "docker",
            "exec",
            cid,
            "psql",
            "-U",
            "postgres",
            "-d",
            "isolated_restore",
            "-Atc",
            "select count(*) from knowledge_documents",
        )
        == "1"
    )
    print("Isolated pg_dump/restore OK")

    run("docker", "exec", cid, "createdb", "-U", "postgres", "clean")
    os.environ["DATABASE_URL"] = os.environ["DATABASE_URL"].rsplit("/", 1)[0] + "/clean"
    upgrade("head")
    print("Fresh migration OK")
    run("docker", "exec", cid, "createdb", "-U", "postgres", "tests")
    os.environ["TEST_DATABASE_URL"] = (
        os.environ["DATABASE_URL"].rsplit("/", 1)[0] + "/tests"
    )
    sp.run([sys.executable, "-m", "pytest", "-q", "--tb=line"], check=True)

finally:
    run("docker", "stop", cid)
