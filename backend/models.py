from database import db
import hashlib
import os

SCHEMA = """
CREATE TABLE IF NOT EXISTS roles (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    login         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role_id       INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    login      TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS statuses (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS initiatives (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'proposal'
                CHECK (status IN ('proposal', 'discussion')),
    status_id   INTEGER,
    author      TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (status_id) REFERENCES statuses(id)
);

CREATE TABLE IF NOT EXISTS comments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    initiative_id INTEGER NOT NULL,
    author        TEXT NOT NULL,
    text          TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (initiative_id) REFERENCES initiatives (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS status_history (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    initiative_id INTEGER NOT NULL,
    old_status_id INTEGER,
    new_status_id INTEGER NOT NULL,
    changed_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (initiative_id) REFERENCES initiatives(id) ON DELETE CASCADE,
    FOREIGN KEY (old_status_id) REFERENCES statuses(id),
    FOREIGN KEY (new_status_id) REFERENCES statuses(id)
);

CREATE INDEX IF NOT EXISTS idx_status_history_initiative_id
ON status_history (initiative_id);
"""

STATUS_TRIGGERS = """
CREATE TRIGGER IF NOT EXISTS set_initial_status
AFTER INSERT ON initiatives
FOR EACH ROW
WHEN NEW.status_id IS NULL
BEGIN
    UPDATE initiatives
    SET status_id = (SELECT id FROM statuses WHERE name = 'На рассмотрении')
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS save_initial_status
AFTER INSERT ON initiatives
FOR EACH ROW
WHEN NEW.status_id IS NOT NULL
BEGIN
    INSERT INTO status_history (initiative_id, old_status_id, new_status_id)
    VALUES (NEW.id, NULL, NEW.status_id);
END;

CREATE TRIGGER IF NOT EXISTS save_status_change
AFTER UPDATE OF status_id ON initiatives
FOR EACH ROW
WHEN OLD.status_id IS NOT NEW.status_id AND NEW.status_id IS NOT NULL
BEGIN
    INSERT INTO status_history (initiative_id, old_status_id, new_status_id)
    VALUES (NEW.id, OLD.status_id, NEW.status_id);
END;

CREATE TRIGGER IF NOT EXISTS prevent_empty_status
BEFORE UPDATE OF status_id ON initiatives
FOR EACH ROW
WHEN NEW.status_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'Статус инициативы не может быть пустым');
END;
"""

SEED_ROLES = [
    ("employee",),
    ("moderator",),
]

SEED_STATUSES = [
    ("На рассмотрении",),
    ("Сделано",),
    ("Отклонено",),
]

SEED_INITIATIVES = [
    ("Больше розеток в коворкинге", "Сейчас розеток не хватает, студенты сидят на полу рядом с удлинителями.", "discussion", "Иван Петров"),
    ("Кофемашина на первом этаже", "Предлагаю поставить кофемашину рядом с гардеробом.", "proposal", "Анна Смирнова"),
    ("Продлить работу библиотеки", "Хорошо бы, чтобы библиотека работала до 22:00 в сессию.", "discussion", "Иван Петров"),
    ("Стойки для велосипедов", "У входа в корпус нет места, где можно безопасно оставить велосипед.", "proposal", "Олег Соколов"),
    ("Зона отдыха с пуфами", "Мягкая зона для отдыха между парами на втором этаже.", "proposal", "Иван Петров"),
]

SEED_COMMENTS = [
    (1, "Иван Петров", "Поддерживаю, розеток правда не хватает."),
    (1, "Анна Смирнова", "Можно начать с одного этажа."),
    (2, "Иван Петров", "Кофемашина была бы отличной идеей."),
]

def init_db():
    with db() as conn:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.executescript(SCHEMA)

        conn.executemany(
            "INSERT OR IGNORE INTO roles (name) VALUES (?)",
            SEED_ROLES
        )
        mod_exists = conn.execute("SELECT 1 FROM users WHERE login = 'admin'").fetchone()
        if not mod_exists:
            salt = os.urandom(16)
            digest = hashlib.pbkdf2_hmac("sha256", b"admin123", salt, 200_000)
            pw_hash = salt.hex() + ":" + digest.hex()
            mod_role = conn.execute("SELECT id FROM roles WHERE name = 'moderator'").fetchone()["id"]
            conn.execute(
                "INSERT INTO users (login, password_hash, role_id) VALUES (?, ?, ?)",
                ("admin", pw_hash, mod_role)
            )

        conn.executemany(
            "INSERT OR IGNORE INTO statuses (name) VALUES (?)",
            SEED_STATUSES
        )

        conn.executescript(STATUS_TRIGGERS)

        count = conn.execute("SELECT COUNT(*) FROM initiatives").fetchone()[0]
        if count == 0:
            conn.executemany(
                "INSERT INTO initiatives (title, description, status, author) VALUES (?, ?, ?, ?)",
                SEED_INITIATIVES
            )
            conn.executemany(
                "INSERT INTO comments (initiative_id, author, text) VALUES (?, ?, ?)",
                SEED_COMMENTS
            )

def get_statuses():
    with db() as conn:
        rows = conn.execute("SELECT id, name FROM statuses ORDER BY id").fetchall()
        return [{"id": r["id"], "name": r["name"]} for r in rows]

def get_status_history(initiative_id: int):
    with db() as conn:
        rows = conn.execute(
            """
            SELECT
                sh.id,
                sh.initiative_id,
                sh.old_status_id,
                old_s.name AS old_status,
                sh.new_status_id,
                new_s.name AS new_status,
                sh.changed_at
            FROM status_history AS sh
            LEFT JOIN statuses AS old_s ON sh.old_status_id = old_s.id
            JOIN statuses AS new_s ON sh.new_status_id = new_s.id
            WHERE sh.initiative_id = ?
            ORDER BY sh.changed_at DESC, sh.id DESC
            """,
            (initiative_id,)
        ).fetchall()
        return [dict(r) for r in rows]
