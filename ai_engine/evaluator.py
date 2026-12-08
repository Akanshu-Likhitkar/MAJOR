import os,re
from functools import lru_cache
from ai_engine.career import similarity
@lru_cache(maxsize=1)
def model():
 from sentence_transformers import SentenceTransformer
 return SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2',device='cpu')
def evaluate(answer,ref,keys,seconds,voice=False):
 sim=similarity(ref,answer); method='TF-IDF lexical fallback'
 if os.getenv('TM_SEMANTIC')=='1':
  try:
   a,b=model().encode([ref,answer],normalize_embeddings=True);sim=max(0,min(1,float(a@b)));method='MiniLM semantic embeddings'
  except Exception:pass
 found=[k for k in keys if k and k.lower() in answer.lower()];missing=[k for k in keys if k and k not in found];coverage=len(found)/max(1,len(keys));words=re.findall(r'\b\w+\b',answer);fillers=len(re.findall(r'\b(?:um|uh|erm|you know)\b',answer,re.I));return dict(score=round(100*(.65*sim+.35*coverage)),similarity=round(sim*100),method=method,coverage=round(coverage*100),missing=missing,fillers=fillers,wpm=round(len(words)*60/seconds) if seconds and voice else None,seconds=round(seconds,1),words=len(words),voice=voice,reference=ref,feedback='Review: '+', '.join(missing) if missing else 'Key concepts covered; add a concrete example.')
