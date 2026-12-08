import hashlib
import hmac
import secrets
import time

from fastapi import APIRouter, HTTPException, Request, Depends
from pydantic import BaseModel, Field
from backend.database import db

router = APIRouter()

TOKEN_EXPIRY = 86400


# =====================================
# CREDENTIALS
# =====================================

class Credentials(BaseModel):

    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)


# =====================================
# DATABASE TABLES
# =====================================

def tables(c):

    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            email TEXT PRIMARY KEY,
            salt TEXT,
            digest TEXT
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS tokens (
            token TEXT PRIMARY KEY,
            email TEXT,
            expires INTEGER
        )
    """)


# =====================================
# PASSWORD HASHING
# =====================================

def digest(password, salt):

    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        bytes.fromhex(salt),
        300000
    ).hex()


# =====================================
# TOKEN GENERATION
# =====================================

def token(c, email):

    now = int(time.time())

    c.execute(
        "DELETE FROM tokens WHERE expires <= ?",
        (now,)
    )

    t = secrets.token_urlsafe(32)

    c.execute(
        "INSERT INTO tokens VALUES (?, ?, ?)",
        (t, email, now + TOKEN_EXPIRY)
    )

    return {
        "success": True,
        "token": t,
        "email": email,
        "token_type": "Bearer",
        "expires_in": TOKEN_EXPIRY
    }


# =====================================
# REGISTER
# =====================================

@router.post("/api/register")
def register(b: Credentials):

    email = b.email.strip().lower()

    if (
        email.count("@") != 1
        or not all(email.split("@"))
        or any(ch.isspace() for ch in email)
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid email address"
        )

    with db() as c:

        tables(c)

        existing = c.execute(
            "SELECT 1 FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Account already exists"
            )

        salt = secrets.token_hex(16)

        hashed_password = digest(b.password, salt)

        c.execute(
            "INSERT INTO users VALUES (?, ?, ?)",
            (email, salt, hashed_password)
        )

        return token(c, email)


# =====================================
# LOGIN
# =====================================

@router.post("/api/login")
def login(b: Credentials):

    email = b.email.strip().lower()

    with db() as c:

        tables(c)

        user = c.execute(
            "SELECT salt, digest FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if not user:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        valid_password = hmac.compare_digest(
            digest(b.password, user[0]),
            user[1]
        )

        if not valid_password:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        return token(c, email)


# =====================================
# EXTRACT TOKEN
# =====================================

def get_token(request: Request):

    authorization = request.headers.get(
        "Authorization", ""
    )

    parts = authorization.split()

    if len(parts) != 2 or parts[0].lower() != "bearer":

        raise HTTPException(
            status_code=401,
            detail="Sign in first",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return parts[1]


# =====================================
# AUTHENTICATED USER
# =====================================

def current(request: Request):

    t = get_token(request)

    with db() as c:

        tables(c)

        user = c.execute(
            """
            SELECT email FROM tokens
            WHERE token = ? AND expires > ?
            """,
            (t, int(time.time()))
        ).fetchone()

    if not user:

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return user[0]


# =====================================
# CURRENT USER PROFILE
# =====================================

@router.get("/api/me")
def profile(user: str = Depends(current)):

    return {
        "success": True,
        "authenticated": True,
        "email": user
    }


# =====================================
# LOGOUT
# =====================================

@router.post("/api/logout")
def logout(request: Request):

    t = get_token(request)

    with db() as c:

        tables(c)

        c.execute(
            "DELETE FROM tokens WHERE token = ?",
            (t,)
        )

    return {
        "success": True,
        "message": "Logged out successfully"
    }