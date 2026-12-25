import random
from database import db
from werkzeug.security import generate_password_hash

def random_user_id():
    return random.randint(10000000000, 99999999999)

SCHEMA = """
CREATE TABLE IF NOT EXISTS statuses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);
"""

SCHEMA += """
CREATE TABLE IF NOT EXISTS status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    initiative_id INTEGER NOT NULL,
    old_status_id INTEGER,
    new_status_id INTEGER NOT NULL,
    changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (initiative_id)
        REFERENCES initiatives(id)
        ON DELETE CASCADE,

    FOREIGN KEY (old_status_id)
        REFERENCES statuses(id),

    FOREIGN KEY (new_status_id)
        REFERENCES statuses(id)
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
    SET status_id = (
        SELECT id
        FROM statuses
        WHERE name = 'На рассмотрении'
    )
    WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS save_initial_status
AFTER INSERT ON initiatives
FOR EACH ROW
WHEN NEW.status_id IS NOT NULL
BEGIN
    INSERT INTO status_history (
        initiative_id,
        old_status_id,
        new_status_id
    )
    VALUES (
        NEW.id,
        NULL,
        NEW.status_id
    );
END;

CREATE TRIGGER IF NOT EXISTS save_status_change
AFTER UPDATE OF status_id ON initiatives
FOR EACH ROW
WHEN OLD.status_id IS NOT NEW.status_id
    AND NEW.status_id IS NOT NULL
BEGIN
    INSERT INTO status_history (
        initiative_id,
        old_status_id,
        new_status_id
    )
    VALUES (
        NEW.id,
        OLD.status_id,
        NEW.status_id
    );
END;

CREATE TRIGGER IF NOT EXISTS prevent_empty_status
BEFORE UPDATE OF status_id ON initiatives
FOR EACH ROW
WHEN NEW.status_id IS NULL
BEGIN
    SELECT RAISE(
        ABORT,
        'Статус инициативы не может быть пустым'
    );
END;
"""


SEED_STATUSES = [
    ("На рассмотрении",),
    ("Сделано",),
    ("Отклонено",),
]

SEED_USERS = [
    ("Иван Петров", "ivan", "123456"),
    ("Анна Смирнова", "anna", "123456"),
    ("Мария Соколова", "maria", "123456"),
    ("Олег Соколов", "oleg", "123456"),
    ("Елена Волкова", "elena", "123456"),
    ("Дмитрий Козлов", "dmitry", "123456"),
    ("София Лебедева", "sofia", "123456"),
    ("Алексей Морозов", "alexey", "123456"),
    ("Петр Волков", "petr", "123456"),
    ("Екатерина Смирнова", "katya", "123456"),
]

SEED_INITIATIVES = [
    ("Больше розеток в коворкинге", "Сейчас розеток не хватает, студенты сидят на полу рядом с удлинителями.", "discussion", SEED_USERS[0][0]),
    ("Кофемашина на первом этаже", "Предлагаю поставить кофемашину рядом с гардеробом.", "proposal", SEED_USERS[1][0]),
    ("Продлить работу библиотеки", "Хорошо бы, чтобы библиотека работала до 22:00 в сессию.", "discussion", SEED_USERS[0][0]),
    ("Стойки для велосипедов", "У входа в корпус нет места, где можно безопасно оставить велосипед.", "proposal", SEED_USERS[3][0]),
    ("Зона отдыха с пуфами", "Мягкая зона для отдыха между парами на втором этаже.", "proposal", SEED_USERS[0][0]),
    ("Бесплатный Wi-Fi в общежитии", "Скорость интернета в общежитии слишком низкая для учебы и онлайн-занятий.", "discussion", SEED_USERS[2][0]),
    ("Открыть спортзал вечером", "Предлагаю разрешить студентам посещать спортзал после 18:00.", "proposal", SEED_USERS[5][0]),
    ("Питьевые фонтанчики", "На каждом этаже нужны фонтанчики с питьевой водой.", "proposal", SEED_USERS[4][0]),
    ("Книжный обмен в библиотеке", "Сделать полку, где студенты смогут обмениваться книгами.", "discussion", SEED_USERS[6][0]),
    ("Улучшить освещение в парке", "Вечером в парке у корпуса темно и небезопасно.", "proposal", SEED_USERS[7][0]),
    ("Столовая с вегетарианским меню", "Добавить в столовую больше вегетарианских блюд.", "discussion", SEED_USERS[1][0]),
    ("Комната для групповой работы", "Нужна отдельная тихая комната для подготовки к экзаменам в группе.", "proposal", SEED_USERS[2][0]),
    ("Прокат ноутбуков", "Выдавать студентам ноутбуки на время выполнения курсовых работ.", "discussion", SEED_USERS[3][0]),
    ("Цветники у входа", "Высадить цветы и деревья у главного входа в корпус.", "proposal", SEED_USERS[4][0]),
    ("Клуб настольных игр", "Организовать еженедельные встречи клуба настольных игр в коворкинге.", "proposal", SEED_USERS[5][0]),
    ("Зарядка для телефонов в холле", "Установить шкафы с зарядками для телефонов в холле первого этажа.", "proposal", SEED_USERS[8][0]),
    ("Кружки программирования", "Открыть бесплатный кружок программирования для начинающих студентов.", "discussion", SEED_USERS[9][0]),
    ("Тихая зона в библиотеке", "Выделить в библиотеке часть зала как тихую зону без разговоров.", "proposal", SEED_USERS[6][0]),
    ("Велодорожка до корпуса", "Сделать безопасную велодорожку от общежития до учебного корпуса.", "discussion", SEED_USERS[7][0]),
    ("Почта для студенческих работ", "Создать ящик, куда студенты смогут сдавать письменные работы в бумажном виде.", "proposal", SEED_USERS[8][0]),
]


SEED_COMMENTS = [
    (1, SEED_USERS[0][0], "Поддерживаю, розеток правда не хватает."),
    (1, SEED_USERS[1][0], "Можно начать с одного этажа."),
    (2, SEED_USERS[0][0], "Кофемашина была бы отличной идеей."),
    (3, SEED_USERS[1][0], "В сессию библиотека всегда переполнена."),
    (3, SEED_USERS[5][0], "Если продлить до 22:00, многие успеют подготовиться."),
    (4, SEED_USERS[6][0], "Велосипедов становится все больше, стойки нужны."),
    (5, SEED_USERS[2][0], "Пуфы лучше ставить подальше от входа, чтобы не мешали проходу."),
    (6, SEED_USERS[0][0], "Интернет в общежитии отключается каждый вечер."),
    (6, SEED_USERS[6][0], "Поддерживаю, на онлайн-лекциях постоянно вылетает."),
    (7, SEED_USERS[5][0], "Вечером в спортзале много свободного времени."),
    (8, SEED_USERS[4][0], "Фонтанчики помогут уменьшить количество пластиковых бутылок."),
    (9, SEED_USERS[1][0], "У меня дома много учебников, могу принести."),
    (10, SEED_USERS[7][0], "Освещение нужно сделать не только у входа, но и на аллее."),
    (11, SEED_USERS[2][0], "Вегетарианское меню нужно не только вегетарианцам, но и тем, кто следит за питанием."),
    (16, SEED_USERS[8][0], "Шкафы с зарядками в холле будут очень востребованы."),
]

def init_db():
    with db() as conn:

    
        conn.execute("PRAGMA foreign_keys = ON")

        conn.executescript(SCHEMA)

        count_users = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        if count_users == 0:
            used_ids = set()
            users_to_insert = []
            for full_name, login, password in SEED_USERS:
                user_id = random_user_id()
                while user_id in used_ids:
                    user_id = random_user_id()
                used_ids.add(user_id)
                users_to_insert.append((user_id, login, generate_password_hash(password)))
            conn.executemany(
                "INSERT INTO users (id, login, password_hash) VALUES (?, ?, ?)",
                users_to_insert
            )

    
        count_statuses = conn.execute("SELECT COUNT(*) FROM statuses").fetchone()[0]
        if count_statuses == 0:
            conn.executemany(
                "INSERT INTO statuses (name) VALUES (?)",
                SEED_STATUSES
            )

        conn.executemany(
            """
            INSERT INTO statuses (name)
            SELECT ?
            WHERE NOT EXISTS (
                SELECT 1 FROM statuses WHERE name = ?
            )
            """,
            [(name, name) for (name,) in SEED_STATUSES]
        )

        columns = conn.execute(
            "PRAGMA table_info(initiatives)"
        ).fetchall()

        column_names = [column[1] for column in columns]

        if "status_id" not in column_names:
            conn.execute(
                """
                ALTER TABLE initiatives
                ADD COLUMN status_id INTEGER
                REFERENCES statuses(id)
                """
            )

        conn.executescript(STATUS_TRIGGERS)

        conn.execute(
            """
            UPDATE initiatives
            SET status_id = (
                SELECT id
                FROM statuses
                WHERE name = 'На рассмотрении'
            )
            WHERE status_id IS NULL
            """
        )

        conn.execute(
            """
            INSERT INTO status_history (
                initiative_id,
                old_status_id,
                new_status_id
            )
            SELECT
                i.id,
                NULL,
                i.status_id
            FROM initiatives AS i
            WHERE i.status_id IS NOT NULL
            AND NOT EXISTS (
                SELECT 1
                FROM status_history AS sh
                WHERE sh.initiative_id = i.id
            )
            """
        )

        count = conn.execute("SELECT COUNT(*) FROM initiatives").fetchone()[0]
        if count == 0:
            conn.executemany(
                "INSERT INTO initiatives (title, description, status, author) VALUES (?, ?, ?, ?)",
                SEED_INITIATIVES)
            conn.executemany(
                "INSERT INTO comments (initiative_id, author, text) VALUES (?, ?, ?)",
                SEED_COMMENTS)


def get_statuses():
    with db() as conn:
        statuses = conn.execute(
            """
            SELECT id, name
            FROM statuses
            ORDER BY id
            """
        ).fetchall()

        return [
            {
                "id": row[0],
                "name": row[1]
            }
            for row in statuses
        ]


def get_initiative_status(initiative_id):
    with db() as conn:
        status = conn.execute(
            """
            SELECT
                s.id,
                s.name
            FROM initiatives AS i
            JOIN statuses AS s
                ON i.status_id = s.id
            WHERE i.id = ?
            """,
            (initiative_id,)
        ).fetchone()

        if status is None:
            return None

        return {
            "id": status[0],
            "name": status[1]
        }

def update_initiative_status(initiative_id, status_id):
    with db() as conn:
        conn.execute("PRAGMA foreign_keys = ON")

        status = conn.execute(
            """
            SELECT id
            FROM statuses
            WHERE id = ?
            """,
            (status_id,)
        ).fetchone()

        if status is None:
            return False

        initiative = conn.execute(
            """
            SELECT id, status_id
            FROM initiatives
            WHERE id = ?
            """,
            (initiative_id,)
        ).fetchone()

        if initiative is None:
            return False

        if initiative[1] == status[0]:
            return True

        cursor = conn.execute(
            """
            UPDATE initiatives
            SET status_id = ?
            WHERE id = ?
            """,
            (status[0], initiative_id)
        )

        return cursor.rowcount == 1

def get_status_history(initiative_id):
    with db() as conn:
        history = conn.execute(
            """
            SELECT
                sh.id,
                sh.initiative_id,
                sh.old_status_id,
                old_status.name AS old_status,
                sh.new_status_id,
                new_status.name AS new_status,
                sh.changed_at

            FROM status_history AS sh

            LEFT JOIN statuses AS old_status
                ON sh.old_status_id = old_status.id

            JOIN statuses AS new_status
                ON sh.new_status_id = new_status.id

            WHERE sh.initiative_id = ?

            ORDER BY sh.changed_at DESC, sh.id DESC
            """,
            (initiative_id,)
        ).fetchall()

        return [
            {
                "id": row[0],
                "initiative_id": row[1],
                "old_status_id": row[2],
                "old_status": row[3],
                "new_status_id": row[4],
                "new_status": row[5],
                "changed_at": row[6]
            }
            for row in history
        ]
