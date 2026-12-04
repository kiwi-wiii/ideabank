from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional

# Инициализация приложения
app = FastAPI(title="IdeaBank API")

# Настройка CORS (разрешаем запросы от фронтенда)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Временная база данных (мок-данные) по полям из ТЗ
INITIATIVES_DB = [
    {
        "id": 1,
        "type": "обсуждение",
        "status": "рассматривается",
        "title": "Не хватает зоны отдыха на 3 этаже",
        "description": "Было бы круто поставить пару пуфиков и кулер, чтобы переключаться между задачами.",
        "author": "alex_dev",
        "created_at": "2026-12-01T10:30:00",
        "comments": [
            {"id": 1, "author": "maria_hr", "text": "Отличная мысль, давайте прикинем бюджет!"}
        ],
        "history": [
            {"date": "2026-12-01T10:30:00", "action": "Создано обсуждение со статусом 'рассматривается'"}
        ]
    },
    {
        "id": 2,
        "type": "предложение",
        "status": "сделано",
        "title": "Закупить зерновой кофе в кухню",
        "description": "Предлагаю заменить растворимый кофе на зерновой средней обжарки.",
        "author": "kiwi-wiii",
        "created_at": "2026-11-28T14:15:00",
        "comments": [],
        "history": [
            {"date": "2026-11-28T14:15:00", "action": "Создано предложение"},
            {"date": "2026-11-30T16:00:00", "action": "Статус изменен на 'сделано'"}
        ]
    },
    {
        "id": 3,
        "type": "предложение",
        "status": "отклонено",
        "title": "Перенести планерки на 8 утра",
        "description": "Чтобы успевать закрывать больше задач до обеда.",
        "author": "ivan_pm",
        "created_at": "2026-11-25T09:00:00",
        "comments": [
            {"id": 2, "author": "olga_lead", "text": "Многие работают из других часовых поясов, не подойдет."}
        ],
        "history": [
            {"date": "2026-11-25T09:00:00", "action": "Создано предложение"},
            {"date": "2026-11-26T12:10:00", "action": "Статус изменен на 'отклонено'"}
        ]
    }
]

# GET-запрос: получение списка инициатив с фильтрацией
@app.get("/api/initiatives")
def get_initiatives(
    type: Optional[str] = None,    # Фильтр по типу (обсуждение / предложение)
    status: Optional[str] = None,  # Фильтр по статусу
    search: Optional[str] = None   # Поиск по названию
):
    result = INITIATIVES_DB

    # Независимая фильтрация по каждому параметру
    if type:
        result = [item for item in result if item["type"].lower() == type.lower()]

    if status:
        result = [item for item in result if item["status"].lower() == status.lower()]

    if search:
        result = [item for item in result if search.lower() in item["title"].lower()]

    return {
        "total": len(result),
        "items": result
    }

# GET-запрос: получение одной конкретной карточки по её ID
@app.get("/api/initiatives/{initiative_id}")
def get_initiative_by_id(initiative_id: int):
    for item in INITIATIVES_DB:
        if item["id"] == initiative_id:
            return item
    raise HTTPException(status_code=404, detail="Инициатива не найдена")
