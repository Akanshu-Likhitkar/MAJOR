import unittest,tempfile
from pathlib import Path
from fastapi.testclient import TestClient
from app import app
import backend.database as database
from datasets.questions import BANK
class V4(unittest.TestCase):
 def test_features(self):
  with tempfile.TemporaryDirectory() as d:
   database.ROOT=Path(d);c=TestClient(app)
   h={'Authorization':'Bearer '+c.post('/api/register',json={'email':'v4@example.com','password':'password123'}).json()['token']}
   self.assertEqual(len(BANK),10);self.assertTrue(all(len(v)==25 for v in BANK.values()))
   a=c.post('/api/analyze',headers=h,json={'resume':'Python','jd':'Python Docker'}).json();self.assertEqual(a['score'],50)
   self.assertEqual(c.post('/api/start',headers=h,json={'count':26}).status_code,422)
   s=c.post('/api/start',headers=h,json={'count':8,'company':'Amazon','experience':'1-3 years','jd':'Python Docker','resume':'Python','rounds':True,'expected_ctc':15}).json();self.assertEqual(s['difficulty'],'Advanced');self.assertEqual(len(set(s['rounds'])),4)
   for i in range(8):
    r=c.post('/api/answer/'+s['id'],headers=h,json={'answer':'um example','seconds':10,'voice':True});self.assertEqual(r.status_code,200,r.text);s=r.json()
   self.assertTrue(s['done']);self.assertTrue(s['roadmap']);self.assertEqual(s['answers'][0]['wpm'],12)
   r=c.get('/api/report/'+s['id']+'.pdf',headers=h);self.assertEqual(r.status_code,200);self.assertTrue(r.content.startswith(b'%PDF'))
   self.assertEqual(c.get('/api/report/'+s['id']+'.pdf').status_code,401)
