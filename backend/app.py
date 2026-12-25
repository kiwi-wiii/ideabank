import hashlib
import hmac
import os
import secrets
from contextlib import asynccontextmanager
from typing import Literal, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from database import db
from models import get_status_history, get_statuses, init_db

Status = Literal["proposal", "discussion"]
RoleName = Literal["employee", "moderator"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="IdeaBank API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- пароли и сессии ----------
def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 200_000)
    return salt.hex() + ":" + digest.hex()


def check_password(password: str, stored: str) -> bool:
    salt_hex, digest_hex = stored.split(":")
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 200_000)
    return hmac.compare_digest(digest.hex(), digest_hex)


def create_session(conn, login: str) -> str:
    token = secrets.token_urlsafe(32)
    conn.execute("INSERT INTO sessions (token, login) VALUES (?, ?)", (token, login))
    return token


def current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    """Определяет пользователя и его роль по токену."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Войдите в аккаунт")
    token = authorization[7:]
    with db() as conn:
        row = conn.execute(
            """
            SELECT u.login, r.name AS role
            FROM sessions s
            JOIN users u ON s.login = u.login
            JOIN roles r ON u.role_id = r.id
            WHERE s.token = ?
            """,
            (token,)
        ).fetchone()
    if row is None:
        raise HTTPException(401, "Сессия истекла, войдите заново")
    return {"login": row["login"], "role": row["role"]}


# ---------- что принимает сервер ----------
class RegisterIn(BaseModel):
    login: str = Field(min_length=2, max_length=30)
    password: str = Field(min_length=6, max_length=100)
    role: RoleName = "employee"


class LoginIn(BaseModel):
    login: str = Field(min_length=1, max_length=30)
    password: str = Field(min_length=1, max_length=100)


class InitiativeIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    status: Status = "proposal"


class InitiativeUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[Status] = None
    status_id: Optional[int] = None


class CommentIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


# ---------- аккаунты ----------
@app.post("/api/register", status_code=201)
def register(data: RegisterIn):
    with db() as conn:
        exists = conn.execute("SELECT 1 FROM users WHERE login = ?", (data.login,)).fetchone()
        if exists:
            raise HTTPException(409, "Пользователь с таким логином уже существует")

        role_row = conn.execute("SELECT id FROM roles WHERE name = ?", (data.role,)).fetchone()
        role_id = role_row["id"] if role_row else 1

        conn.execute(
            "INSERT INTO users (login, password_hash, role_id) VALUES (?, ?, ?)",
            (data.login, hash_password(data.password), role_id)
        )
        token = create_session(conn, data.login)
    return {"token": token, "login": data.login, "role": data.role}


@app.post("/api/login")
def login(data: LoginIn):
    with db() as conn:
        row = conn.execute(
            """
            SELECT u.*, r.name AS role
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.login = ?
            """,
            (data.login,)
        ).fetchone()
        if row is None or not check_password(data.password, row["password_hash"]):
            raise HTTPException(401, "Неверный логин или пароль")
        token = create_session(conn, data.login)
    return {"token": token, "login": data.login, "role": row["role"]}


@app.post("/api/logout", status_code=204)
def logout(authorization: Optional[str] = Header(default=None)):
    if authorization and authorization.startswith("Bearer "):
        with db() as conn:
            conn.execute("DELETE FROM sessions WHERE token = ?", (authorization[7:],))
    return Response(status_code=204)


@app.get("/api/me")
def me(user: dict = Depends(current_user)):
    login_name = user["login"]
    with db() as conn:
        u_row = conn.execute("SELECT created_at FROM users WHERE login = ?", (login_name,)).fetchone()
        n_init = conn.execute("SELECT COUNT(*) FROM initiatives WHERE author = ?", (login_name,)).fetchone()[0]
        n_comm = conn.execute("SELECT COUNT(*) FROM comments WHERE author = ?", (login_name,)).fetchone()[0]
    return {
        "login": login_name,
        "role": user["role"],
        "reg_date": u_row["created_at"][:10],
        "initiatives_count": n_init,
        "comments_count": n_comm,
    }


# ---------- статусы и история ----------
@app.get("/api/statuses")
def list_statuses():
    return get_statuses()


@app.get("/api/initiatives/{initiative_id}/history")
def initiative_history(initiative_id: int):
    with db() as conn:
        exists = conn.execute("SELECT 1 FROM initiatives WHERE id = ?", (initiative_id,)).fetchone()
        if not exists:
            raise HTTPException(404, "Инициатива не найдена")
    return get_status_history(initiative_id)


# ---------- инициативы ----------
@app.get("/api/initiatives")
def list_initiatives():
    with db() as conn:
        rows = conn.execute(
            """
            SELECT i.*, s.name AS status_name
            FROM initiatives i
            LEFT JOIN statuses s ON i.status_id = s.id
            ORDER BY i.id DESC
            """
        )
        return [dict(r) for r in rows]


@app.get("/api/initiatives/{initiative_id}")
def get_initiative(initiative_id: int):
    with db() as conn:
        row = conn.execute(
            """
            SELECT i.*, s.name AS status_name
            FROM initiatives i
            LEFT JOIN statuses s ON i.status_id = s.id
            WHERE i.id = ?
            """,
            (initiative_id,)
        ).fetchone()
    if row is None:
        raise HTTPException(404, "Инициатива не найдена")
    return dict(row)


@app.post("/api/initiatives", status_code=201)
def create_initiative(data: InitiativeIn, user: dict = Depends(current_user)):
    with db() as conn:
        cur = conn.execute(
            "INSERT INTO initiatives (title, description, status, author) VALUES (?, ?, ?, ?)",
            (data.title, data.description, data.status, user["login"])
        )
        row = conn.execute(
            """
            SELECT i.*, s.name AS status_name
            FROM initiatives i
            LEFT JOIN statuses s ON i.status_id = s.id
            WHERE i.id = ?
            """,
            (cur.lastrowid,)
        ).fetchone()
    return dict(row)


@app.put("/api/initiatives/{initiative_id}")
def update_initiative(initiative_id: int, data: InitiativeUpdate, user: dict = Depends(current_user)):
    fields = data.model_dump(exclude_none=True)
    if not fields:
        raise HTTPException(400, "Нечего обновлять")

    is_moderator = user["role"] == "moderator"

    with db() as conn:
        row = conn.execute("SELECT author FROM initiatives WHERE id = ?", (initiative_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "Инициатива не найдена")

        is_author = row["author"] == user["login"]

        if "status_id" in fields:
            if not is_moderator:
                raise HTTPException(403, "Изменять статус инициативы может только модератор")
            st_exists = conn.execute("SELECT 1 FROM statuses WHERE id = ?", (fields["status_id"],)).fetchone()
            if not st_exists:
                raise HTTPException(400, "Указанный статус не существует")

        other_fields = {k for k in fields if k != "status_id"}
        if other_fields and not (is_author or is_moderator):
            raise HTTPException(403, "Можно менять только свои инициативы")

        sets = ", ".join(f"{name} = ?" for name in fields)
        conn.execute(f"UPDATE initiatives SET {sets} WHERE id = ?", (*fields.values(), initiative_id))

        updated = conn.execute(
            """
            SELECT i.*, s.name AS status_name
            FROM initiatives i
            LEFT JOIN statuses s ON i.status_id = s.id
            WHERE i.id = ?
            """,
            (initiative_id,)
        ).fetchone()
    return dict(updated)


@app.delete("/api/initiatives/{initiative_id}", status_code=204)
def delete_initiative(initiative_id: int, user: dict = Depends(current_user)):
    with db() as conn:
        row = conn.execute("SELECT author FROM initiatives WHERE id = ?", (initiative_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "Инициатива не найдена")
        if row["author"] != user["login"] and user["role"] != "moderator":
            raise HTTPException(403, "Удалять инициативу может только автор или модератор")
        conn.execute("DELETE FROM initiatives WHERE id = ?", (initiative_id,))
    return Response(status_code=204)


# ---------- комментарии ----------
@app.get("/api/initiatives/{initiative_id}/comments")
def list_comments(initiative_id: int):
    with db() as conn:
        rows = conn.execute(
            "SELECT * FROM comments WHERE initiative_id = ? ORDER BY id", (initiative_id,)
        )
        return [dict(r) for r in rows]


@app.post("/api/initiatives/{initiative_id}/comments", status_code=201)
def create_comment(initiative_id: int, data: CommentIn, user: dict = Depends(current_user)):
    with db() as conn:
        exists = conn.execute("SELECT 1 FROM initiatives WHERE id = ?", (initiative_id,)).fetchone()
        if not exists:
            raise HTTPException(404, "Инициатива не найдена")
        cur = conn.execute(
            "INSERT INTO comments (initiative_id, author, text) VALUES (?, ?, ?)",
            (initiative_id, user["login"], data.text)
        )
        row = conn.execute("SELECT * FROM comments WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@app.put("/api/comments/{comment_id}")
def update_comment(comment_id: int, data: CommentIn, user: dict = Depends(current_user)):
    with db() as conn:
        row = conn.execute("SELECT author FROM comments WHERE id = ?", (comment_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "Комментарий не найден")
        if row["author"] != user["login"]:
            raise HTTPException(403, "Можно менять только свои комментарии")
        conn.execute("UPDATE comments SET text = ? WHERE id = ?", (data.text, comment_id))
        row = conn.execute("SELECT * FROM comments WHERE id = ?", (comment_id,)).fetchone()
    return dict(row)


@app.delete("/api/comments/{comment_id}", status_code=204)
def delete_comment(comment_id: int, user: dict = Depends(current_user)):
    with db() as conn:
        row = conn.execute("SELECT author FROM comments WHERE id = ?", (comment_id,)).fetchone()
        if row is None:
            raise HTTPException(404, "Комментарий не найден")
        if row["author"] != user["login"] and user["role"] != "moderator":
            raise HTTPException(403, "Удалять комментарий может только автор или модератор")
        conn.execute("DELETE FROM comments WHERE id = ?", (comment_id,))
    return Response(status_code=204)

