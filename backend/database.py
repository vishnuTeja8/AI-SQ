import sqlite3
import json
from datetime import datetime

DB_NAME = "videos.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS videos (
            id TEXT PRIMARY KEY,
            filename TEXT,
            status TEXT,
            upload_time TIMESTAMP,
            transcript TEXT,
            summary TEXT,
            key_points TEXT,
            quiz_data TEXT
        )
    ''')
    conn.commit()
    conn.close()

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn
