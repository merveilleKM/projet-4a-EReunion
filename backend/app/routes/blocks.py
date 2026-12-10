from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Block, Meeting, Participant, Theme, User
from ..schemas import BlockCreate, BlockOut, BlockUpdate

router = APIRouter(tags=["blocks"])


def _check_links(db: Session, meeting_id: int, participant_id: int | None, theme_id: int | None) -> None:
    if participant_id is not None:
        participant = db.get(Participant, participant_id)
        if participant is None or participant.meeting_id != meeting_id:
            raise HTTPException(status_code=422, detail="participant_id does not belong to this meeting")
    if theme_id is not None and db.get(Theme, theme_id) is None:
        raise HTTPException(status_code=422, detail="theme_id does not exist")


@router.get("/meetings/{meeting_id}/blocks", response_model=list[BlockOut])
def list_blocks(
    meeting_id: int,
    participant_id: int | None = None,
    theme_id: int | None = None,
    q: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Filtres optionnels : ?participant_id=, ?theme_id=, ?q=mot-clé."""
    if db.get(Meeting, meeting_id) is None:
        raise HTTPException(status_code=404, detail="Meeting not found")
    query = select(Block).where(Block.meeting_id == meeting_id)
    if participant_id is not None:
        query = query.where(Block.participant_id == participant_id)
    if theme_id is not None:
        query = query.where(Block.theme_id == theme_id)
    if q:
        query = query.where(Block.text.ilike(f"%{q}%"))
    return db.scalars(query.order_by(Block.start_time, Block.id)).all()


@router.post("/meetings/{meeting_id}/blocks", response_model=BlockOut, status_code=status.HTTP_201_CREATED)
def create_block(
    meeting_id: int, data: BlockCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    if db.get(Meeting, meeting_id) is None:
        raise HTTPException(status_code=404, detail="Meeting not found")
    _check_links(db, meeting_id, data.participant_id, data.theme_id)
    block = Block(meeting_id=meeting_id, created_by_id=user.id, **data.model_dump())
    db.add(block)
    db.commit()
    db.refresh(block)
    return block


@router.patch("/blocks/{block_id}", response_model=BlockOut)
def update_block(
    block_id: int, data: BlockUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    block = db.get(Block, block_id)
    if block is None:
        raise HTTPException(status_code=404, detail="Block not found")
    changes = data.model_dump(exclude_unset=True)
    # start_time, end_time et text ne peuvent pas être mis à null ; participant_id et theme_id, oui
    for required in ("start_time", "end_time", "text", "status"):
        if required in changes and changes[required] is None:
            changes.pop(required)

    start = changes.get("start_time", block.start_time)
    end = changes.get("end_time", block.end_time)
    if start >= end:
        raise HTTPException(status_code=422, detail="start_time must be strictly lower than end_time")
    _check_links(db, block.meeting_id, changes.get("participant_id"), changes.get("theme_id"))

    for field, value in changes.items():
        setattr(block, field, value)
    db.commit()
    db.refresh(block)
    return block


@router.delete("/blocks/{block_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_block(block_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    block = db.get(Block, block_id)
    if block is None:
        raise HTTPException(status_code=404, detail="Block not found")
    db.delete(block)
    db.commit()
