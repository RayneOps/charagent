"""Manual deal ledger. No operation here dispatches a customer message."""

import csv
import io
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, AwareDatetime
from sqlalchemy.orm import Session

from database import get_db
from deps import require_agent, require_reader, require_admin
from models import Deal, DealEvent, UserRole

router = APIRouter(prefix="/api/sales", tags=["Sales"])
LAGOS = timezone(timedelta(hours=1))


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class New(Strict):
    contact: str = Field(min_length=1, max_length=80)
    enquiry: str = Field(min_length=1, max_length=2000)


class Line(Strict):
    description: str = Field(min_length=1, max_length=160)
    quantity: int = Field(strict=True, gt=0, le=10000)
    kobo: int = Field(strict=True, gt=0, le=10**10)


class Change(Strict):
    action: Literal[
        "details",
        "revise",
        "approve",
        "external",
        "remind",
        "cancel",
        "complete",
        "reply",
        "win",
        "lose",
        "payment",
        "reverse",
        "note",
        "pause",
        "resume",
    ]
    version: int = Field(ge=1)
    service: str = Field(default="", max_length=120)
    guests: int | None = Field(default=None, gt=0, le=1000000)
    package: str = Field(default="", max_length=120)
    location: str = Field(default="", max_length=160)
    day: date | None = None
    lines: list[Line] = Field(default_factory=list, max_length=30)
    discount: int = Field(default=0, strict=True, ge=0)
    revision: int = 0
    due: AwareDatetime | None = None
    reference: str = Field(default="", max_length=100)
    text: str = Field(default="", max_length=2000)
    amount: int = Field(default=0, strict=True, ge=0, le=10**14)


def check(valid, error="Action unavailable at this stage"):
    if not valid:
        raise HTTPException(409, error)


def initial(data, actor):
    return dict(
        **data.model_dump(),
        stage="New",
        quotes=[],
        payments=[],
        owner=str(actor),
        waiting=True,
        paused=False,
        reminder=None,
        booked=0,
        collected=0,
        notes=[],
        replies=[],
        approved=None,
        external=None,
    )


def advance(state, c, now):
    s = state
    op = c.action
    if op in ("remind", "cancel", "complete", "reply", "win", "lose"):
        s.pop("alerted", None)
    stage = s["stage"]
    open_deal = stage not in ("Won", "Lost")
    quotes = s["quotes"]
    stamp = now.isoformat()
    check(open_deal or op in ("note", "payment", "reverse"))
    if op == "details":
        s.update(
            c.model_dump(
                mode="json", include={"service", "day", "guests", "location", "package"}
            )
        )
        s["stage"] = (
            "Ready to quote"
            if all((c.service, c.location, c.day, c.package, c.guests))
            else "Gathering details"
        )
        s["approved"] = None
        s["valid_after"] = len(quotes)
    elif op == "revise":
        check(
            stage in ("Ready to quote", "Quoted")
            and c.lines
            and c.day
            and c.day >= now.astimezone(LAGOS).date(),
            "Confirm details, line items and a valid expiry first",
        )
        total = sum(x.quantity * x.kobo for x in c.lines) - c.discount
        check(total > 0 and total < 10**15, "Invalid quote total")
        quotes.append(
            dict(
                revision=len(quotes) + 1,
                lines=[x.model_dump() for x in c.lines],
                total=total,
                currency="NGN",
                discount=c.discount,
                expiry=c.day.isoformat(),
            )
        )
        s.update(approved=None, stage="Ready to quote")
    elif op in ("approve", "external"):
        check(
            c.revision == len(quotes)
            and c.revision > s.get("valid_after", 0)
            and stage == "Ready to quote"
            and quotes[-1]["expiry"] >= now.astimezone(LAGOS).date().isoformat(),
            "Review a current, unexpired quote",
        )
        if op == "approve":
            s["approved"] = c.revision
        else:
            check(
                s["approved"] == c.revision and c.reference,
                "Approve this revision and supply external evidence",
            )
            s.setdefault("first_quote", stamp)
            s.update(
                stage="Quoted", external=c.revision, evidence=c.reference, waiting=False
            )
    elif op == "remind":
        check(c.due and c.due > now, "Choose a future reminder")
        s["reminder"] = c.due.astimezone(timezone.utc).isoformat()
    elif op in ("cancel", "complete"):
        check(s["reminder"])
        s["reminder"] = None
    elif op == "reply":
        check(c.text)
        s["replies"].append(c.text)
        s.update(reminder=None, waiting=True, approved=None, paused=True)
    elif op in ("win", "lose"):
        check(c.text, "Provide a reason")
        if op == "win":
            check(stage == "Quoted")
            s["booked"] = quotes[s["external"] - 1]["total"]
        s.update(
            stage="Won" if op == "win" else "Lost",
            reason=c.text,
            closed=stamp,
            reminder=None,
            waiting=False,
        )
    elif op in ("payment", "reverse"):
        check(stage == "Won" and c.reference)
        prior = [p for p in s["payments"] if p["reference"] == c.reference]
        if op == "payment":
            check(
                not prior
                and c.amount
                and c.day
                and c.day <= now.astimezone(LAGOS).date(),
                "Check payment date, amount and unique reference",
            )
            amount, day = c.amount, c.day.isoformat()
        else:
            check(
                len(prior) == 1 and c.text, "Provide an unreversed reference and reason"
            )
            amount, day = -prior[0]["amount"], now.astimezone(LAGOS).date().isoformat()
        s["payments"].append(
            dict(amount=amount, reference=c.reference, day=day, reason=c.text)
        )
        s["collected"] += amount
    elif op == "note":
        check(c.text)
        s["notes"].append(c.text)
    else:
        s.update(paused=op == "pause", approved=None)
    return s


def view(row, member):
    state = row.state
    if member.role == UserRole.VIEWER:
        state = {
            key: state[key]
            for key in ("stage", "booked", "collected", "waiting", "reminder", "paused")
        }
        state["contact"] = "Hidden"
    return dict(id=str(row.id), version=row.version, **state)


@router.post("/{org_id}")
def create(
    org_id: uuid.UUID,
    data: New,
    member=Depends(require_agent),
    db: Session = Depends(get_db),
):
    row = Deal(org=org_id, state=initial(data, member.user_id), version=1)
    db.add(row)
    db.flush()
    db.add(
        DealEvent(
            deal=row.id, version=1, actor=member.user_id, action={"action": "created"}
        )
    )
    db.commit()
    return view(row, member)


@router.get("/{org_id}")
def listing(
    org_id: uuid.UUID, member=Depends(require_reader), db: Session = Depends(get_db)
):
    return [view(r, member) for r in db.query(Deal).filter_by(org=org_id)]


@router.post("/{org_id}/{deal_id}")
def act(
    org_id: uuid.UUID,
    deal_id: uuid.UUID,
    change: Change,
    member=Depends(require_agent),
    db: Session = Depends(get_db),
):
    import copy

    row = db.query(Deal).filter_by(org=org_id, id=deal_id).with_for_update().first()
    if not row:
        raise HTTPException(404, "Unknown opportunity")
    check(
        row.version == change.version,
        "Deal changed. Reload and review before continuing.",
    )
    row.state = advance(copy.deepcopy(row.state), change, datetime.now(timezone.utc))
    row.version += 1
    db.add(
        DealEvent(
            deal=row.id,
            version=row.version,
            actor=member.user_id,
            action=change.model_dump(mode="json", exclude_unset=True),
        )
    )
    db.commit()
    return view(row, member)


@router.get("/{org_id}/export.csv")
def export(
    org_id: uuid.UUID, member=Depends(require_admin), db: Session = Depends(get_db)
):
    out = io.StringIO()
    writer = csv.writer(out, quoting=csv.QUOTE_ALL)
    writer.writerow(
        ["opportunity", "contact", "stage", "booked_kobo", "net_collected_kobo"]
    )
    for row in db.query(Deal).filter_by(org=org_id):
        s = row.state
        contact = s["contact"]
        if contact.lstrip().startswith(("=", "+", "-", "@")):
            contact = "'" + contact
        writer.writerow([row.id, contact, s["stage"], s["booked"], s["collected"]])
    return Response(
        out.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=deals.csv",
            "Cache-Control": "no-store",
        },
    )


demo = APIRouter()
SAMPLE = "How much for small chops for 150 people in Gwarinpa next Saturday?"


@demo.get("/api/sample/{step}")
def sample(step: int):
    if not 0 <= step <= 8:
        raise HTTPException(404)
    now = datetime.now(timezone.utc)
    today = now.astimezone(LAGOS).date()
    tentative = today + timedelta(days=(5 - today.weekday()) % 7 or 7)
    confirmed = tentative + timedelta(days=7)
    seed = New(contact="Sample contact 01", enquiry=SAMPLE)
    state = initial(seed, "Owner")
    state.update(
        stage="Gathering details",
        tentative=str(tentative),
        evidence_fields={
            "Catering": "small chops",
            "Guests": "150 people",
            "Location": "Gwarinpa",
            "Date": "next Saturday",
        },
    )
    steps = [
        dict(
            action="details",
            service="Catering",
            day=confirmed,
            guests=150,
            location="Gwarinpa",
            package="Classic",
        ),
        dict(
            action="revise",
            lines=[dict(description="Classic small chops", quantity=150, kobo=200000)],
            day=tentative,
        ),
        dict(action="approve", revision=1),
        dict(action="external", revision=1, reference="Sample external record"),
        dict(action="remind", due=now + timedelta(days=1)),
        dict(
            action="reply", text="We would like to go ahead. What are the next steps?"
        ),
        dict(action="win", text="Owner confirmed booking"),
        dict(action="payment", reference="Sample deposit", amount=10000000, day=today),
    ]
    for i, action in enumerate(steps[:step]):
        advance(state, Change(version=i + 1, **action), now)
    state["confirmed_date"] = str(confirmed)
    return state
