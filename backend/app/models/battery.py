import uuid
import enum
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    String,
    Integer,
    Float,
    DateTime,
    ForeignKey,
    BigInteger,
    Index,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


def _now():
    return datetime.now(timezone.utc)


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    full_name = Column(String(255), nullable=True)
    role = Column(String(50), nullable=False, default="ev_owner")
    organization = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)

    # Relationships
    vehicles = relationship("Vehicle", back_populates="owner", cascade="all, delete-orphan")
    simulations = relationship("Simulation", back_populates="user", cascade="all, delete-orphan")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("user_profiles.id", ondelete="CASCADE"), nullable=False)
    make = Column(String(100), nullable=False)
    model = Column(String(100), nullable=False)
    year = Column(Integer, nullable=True)
    vin = Column(String(50), nullable=True, unique=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)

    # Relationships
    owner = relationship("UserProfile", back_populates="vehicles")
    batteries = relationship("Battery", back_populates="vehicle", cascade="all, delete-orphan")


class Battery(Base):
    __tablename__ = "batteries"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    vehicle_id = Column(UUID(as_uuid=True), ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False)
    chemistry = Column(String(20), nullable=False, default="NMC")
    nominal_capacity_kwh = Column(Float, nullable=False)
    manufacture_date = Column(DateTime(timezone=True), nullable=True)
    cycle_count = Column(Integer, nullable=False, default=0)
    health_score = Column(Float, nullable=False, default=100.0)
    soh = Column(Float, nullable=False, default=100.0)
    soc = Column(Float, nullable=False, default=80.0)
    status = Column(String(30), nullable=False, default="normal")
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_now, onupdate=_now)

    # Relationships
    vehicle = relationship("Vehicle", back_populates="batteries")
    telemetry_records = relationship(
        "Telemetry", back_populates="battery", cascade="all, delete-orphan", order_by="Telemetry.timestamp"
    )
    alerts = relationship("Alert", back_populates="battery", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="battery", cascade="all, delete-orphan")
    simulations = relationship("Simulation", back_populates="battery", cascade="all, delete-orphan")


class Telemetry(Base):
    __tablename__ = "telemetry"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    battery_id = Column(UUID(as_uuid=True), ForeignKey("batteries.id", ondelete="CASCADE"), nullable=False)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    voltage = Column(Float, nullable=False)
    current = Column(Float, nullable=False)
    temperature = Column(Float, nullable=False)
    soc = Column(Float, nullable=False)
    soh = Column(Float, nullable=False)
    power_kw = Column(Float, nullable=False)
    internal_resistance = Column(Float, nullable=False)
    cycle_count = Column(Integer, nullable=False, default=0)

    # Relationships
    battery = relationship("Battery", back_populates="telemetry_records")

    __table_args__ = (
        Index("ix_telemetry_battery_id_timestamp", "battery_id", "timestamp"),
    )
