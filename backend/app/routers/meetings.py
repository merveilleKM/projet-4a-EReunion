import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import admin_only, current_user, current_user_header_or_query
from ..models import Meeting, Participant, User
from ..schemas import MeetingDetail, MeetingIn, MeetingOut, ParticipantIn, ParticipantOut

router = APIRouter(prefix="/meetings", tags=["meetings"])

ALLOWED_VIDEO = {".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime", ".mkv": "video/x-matroska"}


def _get(db: Session, meeting_id: int) -> Meeting:
    m = db.get(Meeting, meeting_id)
    if not m:
        raise HTTPException(404, "Meeting not found")
    return m


def _out(m: Meeting) -> dict:
    return {"id": m.id, "title": m.title, "date": m.date, "agenda": m.agenda, "has_video": bool(m.video_path)}


@router.get("", response_model=list[MeetingOut])
def list_meetings(db: Session = Depends(get_db), _: User = Depends(current_user)):
    return [_out(m) for m in db.scalars(select(Meeting).order_by(Meeting.date.desc(), Meeting.id.desc()))]


@router.post("", response_model=MeetingOut, status_code=201)
def create_meeting(data: MeetingIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    m = Meeting(**data.model_dump(), created_by=user.id)
    db.add(m)
    db.commit()
    db.refresh(m)
    return _out(m)


@router.get("/{meeting_id}", response_model=MeetingDetail)
def get_meeting(meeting_id: int, db: Session = Depends(get_db), _: User = Depends(current_user)):
    m = _get(db, meeting_id)
    return {**_out(m), "participants": m.participants}


@router.delete("/{meeting_id}", status_code=204)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db), _: User = Depends(admin_only)):
    m = _get(db, meeting_id)
    if m.video_path:
        Path(m.video_path).unlink(missing_ok=True)
    db.delete(m)
    db.commit()


@router.post("/{meeting_id}/participants", response_model=ParticipantOut, status_code=201)
def add_participant(meeting_id: int, data: ParticipantIn, db: Session = Depends(get_db), _: User = Depends(current_user)):
    _get(db, meeting_id)
    p = Participant(meeting_id=meeting_id, **data.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


@router.delete("/{meeting_id}/participants/{pid}", status_code=204)
def delete_participant(meeting_id: int, pid: int, db: Session = Depends(get_db), _: User = Depends(current_user)):
    p = db.get(Participant, pid)
    if not p or p.meeting_id != meeting_id:
        raise HTTPException(404, "Participant not found")
    db.delete(p)
    db.commit()


@router.post("/{meeting_id}/video", response_model=MeetingOut)
def upload_video(meeting_id: int, file: UploadFile, db: Session = Depends(get_db), _: User = Depends(current_user)):
    m = _get(db, meeting_id)
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_VIDEO:
        raise HTTPException(415, f"Unsupported format. Allowed: {', '.join(ALLOWED_VIDEO)}")
    folder = Path(settings.STORAGE_DIR) / "videos"
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / f"{uuid.uuid4().hex}{ext}"
    limit = settings.MAX_VIDEO_MB * 1024 * 1024
    size = 0
    with dest.open("wb") as out:
        while chunk := file.file.read(1024 * 1024):
            size += len(chunk)
            if size > limit:
                out.close()
                dest.unlink(missing_ok=True)
                raise HTTPException(413, f"File too large (max {settings.MAX_VIDEO_MB} MB)")
            out.write(chunk)
    if m.video_path:
        Path(m.video_path).unlink(missing_ok=True)
    m.video_path = str(dest)
    db.commit()
    return _out(m)


@router.get("/{meeting_id}/video")
def get_video(meeting_id: int, db: Session = Depends(get_db), _: User = Depends(current_user_header_or_query)):
    m = _get(db, meeting_id)
    if not m.video_path or not Path(m.video_path).exists():
        raise HTTPException(404, "No video")
    return FileResponse(m.video_path, media_type=ALLOWED_VIDEO.get(Path(m.video_path).suffix, "video/mp4"))
