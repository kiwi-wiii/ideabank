const initiatives = [
  {
    id: 1,
    title: "Больше розеток в коворкинге",
    description: "Сейчас розеток не хватает, студенты сидят на полу рядом с удлинителями.",
    status: "discussion",
    author: "Иван Петров"
  },
  {
    id: 2,
    title: "Кофемашина на первом этаже",
    description: "Предлагаю поставить кофемашину рядом с гардеробом.",
    status: "proposal",
    author: "Анна Смирнова"
  },
  {
    id: 3,
    title: "Продлить работу библиотеки",
    description: "Хорошо бы, чтобы библиотека работала до 22:00 в сессию.",
    status: "discussion",
    author: "Иван Петров"
  },
  {
    id: 4,
    title: "Стойки для велосипедов",
    description: "У входа в корпус нет места, где можно безопасно оставить велосипед.",
    status: "proposal",
    author: "Олег Соколов"
  },
  {
    id: 5,
    title: "Зона отдыха с пуфами",
    description: "Мягкая зона для отдыха между парами на втором этаже.",
    status: "proposal",
    author: "Иван Петров"
  }
];

const comments = [
  { id: 1, initiativeId: 1, author: "Иван Петров",  text: "Поддерживаю, розеток правда не хватает." },
  { id: 2, initiativeId: 1, author: "Анна Smirnova", text: "Можно начать с одного этажа." },
  { id: 3, initiativeId: 2, author: "Иван Петров",  text: "Кофемашина была бы отличной идеей." }
];