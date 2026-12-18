import sqlite3
from flask import Blueprint, render_template, request, redirect
from database import DATABASE, get_db

bp = Blueprint('routes', __name__)

@bp.route('/')
def index():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row

    def get_table(name):
        cursor = conn.execute(f'SELECT * FROM {name}')
        columns = [d[0] for d in cursor.description]
        rows = cursor.fetchall()
        return columns, rows

    users_columns, users = get_table('users')
    initiatives_columns, initiatives = get_table('initiatives')
    comments_columns, comments = get_table('comments')

    conn.close()

    return render_template(
        'index.html',
        users_columns=users_columns,
        users=users,
        initiatives_columns=initiatives_columns,
        initiatives=initiatives,
        comments_columns=comments_columns,
        comments=comments
    )

@bp.route('/add', methods=['POST'])
def add_item():
    name = request.form.get('name', '').strip()
    description = request.form.get('description', '').strip()
    if name:
        conn = get_db()
        conn.execute('INSERT INTO items (name, description) VALUES (?, ?)', (name, description))
        conn.commit()
    return redirect('/')

@bp.route('/delete/<int:item_id>', methods=['POST'])
def delete_item(item_id):
    conn = get_db()
    conn.execute('DELETE FROM items WHERE id = ?', (item_id,))
    conn.commit()
    return redirect('/')
