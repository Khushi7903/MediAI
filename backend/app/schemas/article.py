from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class ArticleCreate(BaseModel):
    title: str
    content: str
    summary: Optional[str] = None
    image_url: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    is_published: bool = True


class ArticleUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    summary: Optional[str] = None
    image_url: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    is_published: Optional[bool] = None


class ArticleAuthor(BaseModel):
    id: int
    full_name: str
    username: str
    role: str
    profile_picture: Optional[str] = None
    specialization: Optional[str] = None

    class Config:
        from_attributes = True


class ArticleResponse(BaseModel):
    id: int
    title: str
    content: str
    summary: Optional[str] = None
    image_url: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    author_id: int
    author: ArticleAuthor
    is_published: bool
    views: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
