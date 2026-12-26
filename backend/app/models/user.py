
from sqlalchemy import Column, Integer, String, Float, JSON
from backend.app.database import Base


class User(Base):

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=True)

    email = Column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    address = Column(String(255), nullable=True)

    diet = Column(String(30), nullable=False)

    allergens = Column(JSON, default=list, nullable=False)

    city = Column(String(100), nullable=False)

    budget = Column(Float, default=500, nullable=False)

    # Authentication fields
    password_hash = Column(String(255), nullable=True)

    token_hash = Column(String(64), unique=True, nullable=True)
