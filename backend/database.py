import sqlite3
from contextlib import contextmanager
from pathlib import Path

DATABASE = Path(__file__).parent / "ideabank.db"

@contextmanager
def db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row          # строки как словари
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()                       # успех: сохраняем
    finally:
        conn.close()