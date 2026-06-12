from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError, ExpiredSignatureError
from typing import Optional
import logging

from app.config import settings

logger = logging.getLogger(__name__)

# HTTPBearer scheme — auto=False so missing tokens don't automatically 401
oauth2_scheme = HTTPBearer(auto_error=False)

# Mock user ID used in development when no token is provided
DEV_MOCK_USER_ID = "00000000-0000-0000-0000-000000000001"


def verify_supabase_jwt(token: str) -> dict:
    """
    Decode and verify a Supabase-issued JWT using the project's JWT secret.

    Returns the full decoded payload on success.
    Raises HTTPException 401 on failure.
    """
    try:
        payload = jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            options={"verify_aud": False},  # Supabase does not set a standard audience
        )
        return payload
    except ExpiredSignatureError:
        logger.warning("JWT token has expired.")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except JWTError as exc:
        logger.warning("JWT verification failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(oauth2_scheme),
) -> str:
    """
    FastAPI dependency that extracts and validates the current user from the
    Bearer token in the Authorization header.

    In development mode (ENVIRONMENT=development), if no token is provided,
    a mock user ID is returned to simplify local testing.

    Returns the user's UUID as a string (the `sub` claim of the JWT).
    """
    if credentials is None:
        if settings.ENVIRONMENT == "development":
            logger.debug("No token provided — returning mock user for development.")
            return DEV_MOCK_USER_ID
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. Bearer token required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    payload = verify_supabase_jwt(token)

    user_id: Optional[str] = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token payload missing 'sub' claim.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user_id
