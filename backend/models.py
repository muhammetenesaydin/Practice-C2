from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class WordTimestamp(BaseModel):
    word: str
    start: float
    end: float
    probability: Optional[float] = None


class Sentence(BaseModel):
    id: str
    start: float
    end: float
    text: str
    words: List[WordTimestamp] = Field(default_factory=list)


class Paragraph(BaseModel):
    id: str
    start: float
    end: float
    sentences: List[Sentence] = Field(default_factory=list)


class TypingStat(BaseModel):
    self_pct: float = 0.0
    hints_used: int = 0
    mistakes: int = 0
    wpm: int = 0
    completed_at: Optional[str] = None


class Project(BaseModel):
    id: str
    title: str
    source_type: str  # "upload" | "youtube" | "demo"
    source_url: Optional[str] = None
    media_filename: Optional[str] = None
    media_url: Optional[str] = None
    duration: float = 0.0
    paragraphs: List[Paragraph] = Field(default_factory=list)
    vocab_notes: Dict[str, str] = Field(default_factory=dict)
    typing_stats: Dict[str, TypingStat] = Field(default_factory=dict)
    created_at: str
    updated_at: str


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    paragraphs: Optional[List[Paragraph]] = None
    vocab_notes: Optional[Dict[str, str]] = None
    typing_stats: Optional[Dict[str, TypingStat]] = None


class YouTubeRequest(BaseModel):
    url: str
    language: str = "auto"
    title: Optional[str] = None


class JobStatus(BaseModel):
    job_id: str
    status: str  # "pending" | "downloading" | "extracting" | "transcribing" | "completed" | "error"
    progress: int = 0
    message: str = ""
    project_id: Optional[str] = None
    error: Optional[str] = None
