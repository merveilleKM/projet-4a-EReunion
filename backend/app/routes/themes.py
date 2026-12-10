from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Theme
from ..schemas import ThemeCreate, ThemeOut

router = APIRouter(prefix="/themes", tags=["themes"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[ThemeOut])
def list_themes(db: Session = Depends(get_db)):
    return db.scalars(select(Theme).order_by(Theme.name)).all()


@router.post("", response_model=ThemeOut, status_code=status.HTTP_201_CREATED)
def create_theme(data: ThemeCreate, db: Session = Depends(get_db)):
    name = data.name.strip()
    if db.scalar(select(Theme).where(Theme.name == name)):
        raise HTTPException(status_code=409, detail="Theme already exists")
    theme = Theme(name=name)
    db.add(theme)
    db.commit()
    db.refresh(theme)
    return theme
