import os
from pathlib import Path
import psycopg
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')

db_name = os.getenv('POSTGRES_DB', 'shadow_works')
db_user = os.getenv('POSTGRES_USER', 'postgres')
db_password = os.getenv('POSTGRES_PASSWORD', 'postgres')
db_host = os.getenv('POSTGRES_HOST', '127.0.0.1')
db_port = os.getenv('POSTGRES_PORT', '5432')

conn = psycopg.connect(
    host=db_host,
    port=db_port,
    dbname='postgres',
    user=db_user,
    password=db_password,
    autocommit=True,
)
with conn.cursor() as cur:
    cur.execute('SELECT 1 FROM pg_database WHERE datname = %s', (db_name,))
    if not cur.fetchone():
        cur.execute(f'CREATE DATABASE "{db_name}"')
        print(f'Created PostgreSQL database: {db_name}')
    else:
        print(f'PostgreSQL database already exists: {db_name}')
conn.close()
