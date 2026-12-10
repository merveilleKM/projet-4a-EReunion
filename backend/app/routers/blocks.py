from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import current_user
from ..models import Block, Meeting, Participant, User
from ..schemas import BlockIn, BlockOut, BlockUpdate

router = APIRouter(tags=["blocks"])


def _check_participant(db: Session, meeting_id: int, pid: int | None):
    if pid is None:
        return
    p = db.get(Participant, pid)
    if not p or p.meeting_id != meeting_id:
        raise HTTPException(422, "Participant does not belong to this meeting")


@router.get("/meetings/{meeting_id}/blocks", response_model=list[BlockOut])
def list_blocks(
    meeting_id: int,
    q: str | None = None,
    participant_id: int | None = None,
    theme: str | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(current_user),
):
    if not db.get(Meeting, meeting_id):
        raise HTTPException(404, "Meeting not found")
    stmt = select(Block).where(Block.meeting_id == meeting_id)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(Block.text.ilike(like), Block.theme.ilike(like)))
    if participant_id:
        stmt = stmt.where(Block.participant_id == participant_id)
    if theme:
        stmt = stmt.where(Block.theme == theme)
    return db.scalars(stmt.order_by(Block.start_s)).all()


@router.post("/meetings/{meeting_id}/blocks", response_model=BlockOut, status_code=201)
def create_block(meeting_id: int, data: BlockIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if not db.get(Meeting, meeting_id):
        raise HTTPException(404, "Meeting not found")
    _check_participant(db, meeting_id, data.participant_id)
    b = Block(meeting_id=meeting_id, created_by=user.id, **data.model_dump())
    db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.patch("/blocks/{block_id}", response_model=BlockOut)
def update_block(block_id: int, data: BlockUpdate, db: Session = Depends(get_db), _: User = Depends(current_user)):
    b = db.get(Block, block_id)
    if not b:
        raise HTTPException(404, "Block not found")
    changes = data.model_dump(exclude_unset=True)
    if "participant_id" in changes:
        _check_participant(db, b.meeting_id, changes["participant_id"])
    for k, v in changes.items():
        setattr(b, k, v)
    if b.end_s is not None and b.end_s <= b.start_s:
        raise HTTPException(422, "end_s must be greater than start_s")
    db.commit()
    db.refresh(b)
    return b


@router.delete("/blocks/{block_id}", status_code=204)
def delete_block(block_id: int, db: Session = Depends(get_db), _: User = Depends(current_user)):
    b = db.get(Block, block_id)
    if not b:
        raise HTTPException(404, "Block not found")
    db.delete(b)
    db.commit()
