import unittest,tempfile
from pathlib import Path
from fastapi.testclient import TestClient
from app import app
import backend.database as database
class Flow(unittest.TestCase):
 def test_interview(self):
  with tempfile.TemporaryDirectory() as d:
   database.ROOT=Path(d)
   c=TestClient(app)
   self.assertEqual(c.get('/').status_code,200)
   self.assertEqual(c.get('/api/history').status_code,401)
   r=c.post('/api/register',json={'email':'test@example.com','password':'testpassword'});self.assertEqual(r.status_code,200)
   h={'Authorization':'Bearer '+r.json()['token']}
   s=c.post('/api/start',headers=h,json={'count':3}).json()
   for i in range(3):
    r=c.post('/api/answer/'+s['id'],headers=h,json={'answer':'Training data generalization regularization cross validation','seconds':10});self.assertEqual(r.status_code,200)
   self.assertTrue(r.json()['done']);self.assertEqual(len(c.get('/api/history',headers=h).json()),1)
   other=c.post('/api/register',json={'email':'other@example.com','password':'testpassword'}).json();oh={'Authorization':'Bearer '+other['token']};self.assertEqual(c.get('/api/history',headers=oh).json(),[]);self.assertEqual(c.post('/api/finish/'+s['id'],headers=oh).status_code,404)
if __name__=='__main__':unittest.main()
