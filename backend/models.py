from database import db

SCHEMA = """
CREATE TABLE IF NOT EXISTS initiatives (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'proposal'
                CHECK (status IN ('proposal', 'discussion')),
    author      TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS comments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    initiative_id INTEGER NOT NULL,
    author        TEXT NOT NULL,
    text          TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (initiative_id) REFERENCES initiatives (id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    login         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    login      TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""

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
        conn.executescript(SCHEMA)
        count = conn.execute("SELECT COUNT(*) FROM initiatives").fetchone()[0]
        if count == 0:   # заполняем только пустую базу
            conn.executemany(
                "INSERT INTO initiatives (title, description, status, author) VALUES (?, ?, ?, ?)",
                SEED_INITIATIVES)
            conn.executemany(
                "INSERT INTO comments (initiative_id, author, text) VALUES (?, ?, ?)",
                SEED_COMMENTS)
