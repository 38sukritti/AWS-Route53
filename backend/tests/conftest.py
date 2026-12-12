from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import hash_password
from app.database.base import Base
from app.database.database import get_db
from app.main import app
from app.models.user import User


@pytest.fixture()
def db_session(tmp_path) -> Generator[Session, None, None]:
    db_file = tmp_path / "test_route53.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    session = TestingSessionLocal()
    try:
        user_a = User(
            username="alice-admin",
            email="alice@example.com",
            hashed_password=hash_password("AlicePass!2026"),
            aws_account_id="111122223333",
            is_active=True,
        )
        user_b = User(
            username="bob-devops",
            email="bob@example.com",
            hashed_password=hash_password("BobPass!2026"),
            aws_account_id="444455556666",
            is_active=True,
        )
        session.add_all([user_a, user_b])
        session.commit()
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def login_as(client: TestClient, identifier: str, password: str, remember_me: bool = False) -> str:
    res = client.post(
        "/api/auth/login",
        json={"identifier": identifier, "password": password, "remember_me": remember_me},
    )
    assert res.status_code == 200, res.text
    return res.json()["access_token"]
