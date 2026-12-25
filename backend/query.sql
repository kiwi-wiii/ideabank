CREATE TABLE IF NOT EXISTS users (
    user_id TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    age INTEGER NOT NULL,
    CHECK (length(user_id) = 11 AND user_id NOT GLOB '*[^0-9]*'),
    CHECK (age BETWEEN 0 AND 150)
);

CREATE TABLE IF NOT EXISTS statuses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS initiatives (
    initiative_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    title TEXT NOT NULL,
    initiative_text TEXT NOT NULL,
    status_id INTEGER REFERENCES statuses(id)
);

CREATE TABLE IF NOT EXISTS comments (
    comment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    initiative_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    comment_text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (initiative_id) REFERENCES initiatives (initiative_id)
);

INSERT INTO users (user_id, username, age) VALUES
('10293847561', 'Alice Walker', 29),
('29384756102', 'Brian Miller', 34),
('38475610293', 'Clara Evans', 22),
('47561029384', 'David Ross', 41),
('56102938475', 'Emma Davis', 27);

INSERT OR IGNORE INTO statuses (name) VALUES
('На рассмотрении'),
('Сделано'),
('Отклонено');

INSERT INTO initiatives (initiative_id, user_id, author_name, title, initiative_text, status) VALUES
(1, '10293847561', 'Alice Walker', 'Separate Waste Collection', 'Implement multi-stream sorting bins across the city', 'Approved'),
(2, '29384756102', 'Brian Miller', 'Public Bike Sharing', 'Launch an urban network of rental bicycles and docks', 'Under Review'),
(3, '38475610293', 'Clara Evans', 'Solar Powered Streetlights', 'Replace traditional lamps with solar-powered LED fixtures', 'In Progress'),
(4, '47561029384', 'David Ross', 'Community Garden Network', 'Convert vacant public land into urban gardens', 'New'),
(5, '56102938475', 'Emma Davis', 'Digital Public Library', 'Provide free digital access to educational literature', 'Approved'),
(6, '10293847561', 'Alice Walker', 'Pedestrian Downtown Zone', 'Restrict car traffic in the central district on weekends', 'Under Review'),
(7, '29384756102', 'Brian Miller', 'Clean River Campaign', 'Organize volunteer riverbank cleanups with municipal support', 'In Progress'),
(8, '38475610293', 'Clara Evans', 'Electric Bus Transition', 'Replace diesel transit buses with electric models', 'New'),
(9, '47561029384', 'David Ross', 'Youth Sports Hubs', 'Renovate neighborhood courts with open community access', 'Approved'),
(10, '56102938475', 'Emma Davis', 'Free Public Wi-Fi', 'Install public Wi-Fi hotspots in city parks and squares', 'Under Review');

INSERT INTO comments (initiative_id, username, comment_text) VALUES
(1, 'Brian Miller', 'Great idea, especially for high-density residential areas.'),
(1, 'Clara Evans', 'We will need clear informational posters on each bin.'),
(2, 'David Ross', 'Please ensure docks are located near metro stations.'),
(3, 'Emma Davis', 'Solar fixtures will significantly lower municipal electricity costs.'),
(6, 'Brian Miller', 'Weekend pedestrian zones will boost local small businesses.');

SELECT * FROM users;
SELECT * FROM initiatives;
SELECT * FROM comments;
