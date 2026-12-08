import re
from collections import Counter
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
SKILLS='Python,Java,JavaScript,TypeScript,React,Node.js,SQL,MongoDB,FastAPI,Django,Flask,AWS,Azure,Docker,Kubernetes,Git,TensorFlow,PyTorch,scikit-learn,NLP,RAG,LangChain,Machine Learning,Deep Learning,Excel,Power BI,Tableau,HTML,CSS,REST,Redis,Terraform,Linux,CI/CD'.split(',')
COMPANIES={'General':'','Google':'algorithmic efficiency and scalability','Amazon':'ownership and measurable customer impact','Microsoft':'design choices and collaboration','TCS':'fundamentals and practical implementation','Infosys':'fundamentals and communication','Accenture':'client requirements and delivery','Startup':'rapid delivery and trade-offs'}
def skills(text):return [s for s in SKILLS if re.search(r'(?<!\w)'+re.escape(s)+r'(?!\w)',text,re.I)]
def similarity(a,b):
 try:
  v=TfidfVectorizer(ngram_range=(1,2)).fit_transform([a,b]);return float(cosine_similarity(v[0],v[1])[0,0])
 except ValueError:return 0.
def analyze(resume,jd):
 have=skills(resume); need=skills(jd); missing=[s for s in need if s not in have]; matched=[s for s in need if s in have]; return dict(skills=have,required=need,missing=missing,matched=matched,score=round(100*len(matched)/len(need)) if need else None,text_similarity=round(100*similarity(resume,jd)))
def roadmap(s):
 gaps=Counter(k for a in s['answers'] for k in a['missing']); topics=list(dict.fromkeys(s.get('analysis',{}).get('missing',[])+[k for k,_ in gaps.most_common(8)]))[:8];return [{'day':i+1,'topic':t,'task':f'Review {t}, implement a small example, then explain it aloud and retake a question.'} for i,t in enumerate(topics)]
