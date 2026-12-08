from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from backend.auth import current
from io import BytesIO
from pypdf import PdfReader
router = APIRouter()
@router.post('/api/resume')
async def upload_resume(file: UploadFile = File(...), user: str = Depends(current)):
    raw = await file.read(5*1024*1024+1)
    if len(raw)>5*1024*1024: raise HTTPException(413,'Resume must be under 5 MB.')
    if not raw.startswith(b'%PDF-'): raise HTTPException(400,'Please upload a valid PDF resume.')
    try:
        reader=PdfReader(BytesIO(raw))
        if reader.is_encrypted: raise ValueError('encrypted')
        if len(reader.pages)>20: raise ValueError('too many pages')
        text='\n'.join(p.extract_text() or '' for p in reader.pages).strip()
    except Exception: raise HTTPException(400,'Unable to read PDF. Use an unlocked PDF of up to 20 pages.')
    if not text: raise HTTPException(400,'No readable text found. Use a text-based PDF, not a scan.')
    return {'text':text[:12000]}
