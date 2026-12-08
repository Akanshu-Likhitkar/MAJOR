from contextlib import contextmanager
from pathlib import Path
import sqlite3,json
from fastapi import HTTPException
ROOT=Path(__file__).resolve().parents[1]
@contextmanager
def db():
 c=sqlite3.connect(ROOT/'TalentMind.db')
 try:
  with c:
   c.execute('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, data TEXT)')
   yield c
 finally:c.close()
def save(s):
 with db() as c:c.execute('INSERT OR REPLACE INTO sessions VALUES (?,?)',(s['id'],json.dumps(s)))
def get(i):
 with db() as c:r=c.execute('SELECT data FROM sessions WHERE id=?',(i,)).fetchone()
 if not r:raise HTTPException(404,'Session not found')
 return json.loads(r[0])
