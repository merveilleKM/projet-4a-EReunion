import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import get_current_user, get_current_user_header_or_query, require_admin
from ..config import settings
from ..database import get_db
from ..models import Meeting, Participant, User
from ..schemas import (
    MeetingCreate,
    MeetingDetail,
    MeetingOut,
    MeetingUpdate,
    ParticipantCreate,
    ParticipantOut,
)

router = APIRouter(prefix="/meetings", tags=["meetings"])

ALLOWED_VIDEO_EXT = {".mp4", ".webm", ".mov", ".mkv", ".ogg"}


def get_meeting_or_404(meeting_id: int, db: Session) -> Meeting:
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting


def _delete_video_file(meeting: Meeting) -> None:
    if meeting.video_path:
        (Path(settings.storage_dir) / meeting.video_path).unlink(missing_ok=True)


# ---------- Réunions ----------
@router.get("", response_model=list[MeetingOut])
def list_meetings(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.scalars(select(Meeting).order_by(Meeting.meeting_date.desc(), Meeting.id.desc())).all()


@router.post("", response_model=MeetingDetail, status_code=status.HTTP_201_CREATED)
def create_meeting(data: MeetingCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    meeting = Meeting(**data.model_dump(), created_by_id=user.id)
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("/{meeting_id}", response_model=MeetingDetail)
def get_meeting(meeting_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return get_meeting_or_404(meeting_id, db)


@router.patch("/{meeting_id}", response_model=MeetingDetail)
def update_meeting(
    meeting_id: int, data: MeetingUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    meeting = get_meeting_or_404(meeting_id, db)
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(meeting, field, value)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.delete("/{meeting_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    meeting = get_meeting_or_404(meeting_id, db)
    _delete_video_file(meeting)
    db.delete(meeting)
    db.commit()


# ---------- Participants ----------
@router.post("/{meeting_id}/participants", response_model=ParticipantOut, status_code=status.HTTP_201_CREATED)
def add_participant(
    meeting_id: int, data: ParticipantCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    meeting = get_meeting_or_404(meeting_id, db)
    participant = Participant(meeting_id=meeting.id, name=data.name.strip(), role=data.role.strip())
    db.add(participant)
    db.commit()
    db.refresh(participant)
    return participant


@router.delete("/{meeting_id}/participants/{participant_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_participant(
    meeting_id: int, participant_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    participant = db.get(Participant, participant_id)
    if participant is None or participant.meeting_id != meeting_id:
        raise HTTPException(status_code=404, detail="Participant not found")
    db.delete(participant)
    db.commit()


# ---------- Vidéo ----------
@router.post("/{meeting_id}/video", response_model=MeetingDetail)
def upload_video(
    meeting_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    meeting = get_meeting_or_404(meeting_id, db)

    original_name = file.filename or "video"
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_VIDEO_EXT:
        raise HTTPException(status_code=415, detail=f"Unsupported video type. Allowed: {sorted(ALLOWED_VIDEO_EXT)}")

    videos_dir = Path(settings.storage_dir) / "videos"
    videos_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{meeting.id}_{uuid.uuid4().hex}{ext}"  # le nom envoyé par l'utilisateur n'est jamais utilisé comme chemin
    destination = videos_dir / stored_name

    max_bytes = settings.max_video_mb * 1024 * 1024
    written = 0
    try:
        with destination.open("wb") as out:
            while chunk := file.file.read(1024 * 1024):
                written += len(chunk)
                if written > max_bytes:
                    raise HTTPException(status_code=413, detail=f"Video too large (max {settings.max_video_mb} MB)")
                out.write(chunk)
    except Exception:
        destination.unlink(missing_ok=True)
        raise

    _delete_video_file(meeting)  # remplace l'ancienne vidéo éventuelle
    meeting.video_path = f"videos/{stored_name}"
    meeting.video_filename = original_name[:255]
    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("/{meeting_id}/video")
def stream_video(
    meeting_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user_header_or_query)
):
    """Prend en charge les requêtes Range (avance rapide, clic sur un bloc)."""
    meeting = get_meeting_or_404(meeting_id, db)
    if not meeting.video_path:
        raise HTTPException(status_code=404, detail="No video for this meeting")
    path = Path(settings.storage_dir) / meeting.video_path
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Video file missing on server")
    return FileResponse(path, filename=meeting.video_filename, content_disposition_type="inline")
