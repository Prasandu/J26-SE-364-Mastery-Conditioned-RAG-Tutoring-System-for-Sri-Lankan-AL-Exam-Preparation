"""Add practicals, and knowledge for the assistant, from an uploaded PDF.

upload -> choose a practical -> read it (AI proposes, the PDF text decides) -> answer the few open
questions, if any -> preview -> add. Everything is kept in private files on this machine; the
student route returns only finished definitions, never document text or who added them.
"""

import hashlib
import re
import threading
from collections.abc import Callable
from typing import Any

from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict

from app.admin.access import require_content_type
from app.admin.ai_reader import Reader, build_readers
from app.admin.common import AdminApi, storage_errors
from app.admin.extract import document_lines, extract_practicals, extract_single
from app.admin.ingest import DocumentRejected, check_signature, extract_text, safe_display_name
from app.admin.knowledge_feed import FeedError, activate, build_document_version
from app.admin.practical_checks import report, same_practical
from app.admin.practical_plan import (
    PLAN_FORMAT,
    TooManyInstruments,
    apply_answers,
    build_definition,
    evidence,
    questions,
    read_practical,
    translate,
)
from app.admin.store import AdminStore, new_id, now_iso
from app.admin.teaching_routes import LAST_BUNDLED_PRACTICAL, semantic_issues, teaching_store
from app.errors import ApiError

MAX_NUMBER = 99
#: The practical handbook whose 45 practicals ship with the lab.
HANDBOOK_SHA256 = "1d32553317439d992adccc75ba905f98e35b87536607362736f175722ab9fcbe"
_lock = threading.RLock()


class ReadRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    documentId: str
    index: int
    answers: dict[str, dict[str, str]] | None


class AddRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    documentId: str
    index: int


class DocumentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    documentId: str


def _title_key(title: str) -> str:
    return re.sub(r"[^a-z0-9]", "", title.casefold())


def current_plan(plan: dict[str, Any] | None) -> bool:
    """A plan saved before the present checks existed has to be read again."""
    return plan is not None and plan.get("format") == PLAN_FORMAT


def register_practical_routes(
    app: FastAPI,
    api: AdminApi,
    state: Callable[[Request], Any],
    read_limited: Callable[[Request, int], Any],
    readers: list[Reader] | None = None,
) -> None:
    def guarded(request: Request) -> tuple[Any, AdminStore, Any]:
        st, audit_store = api.guard(request)
        store = teaching_store(st.settings)
        return st, store, audit_store if isinstance(audit_store, AdminStore) else store

    def services(st: Any) -> list[Reader]:
        return readers if readers is not None else build_readers(st.settings)

    def library(store: AdminStore) -> list[dict[str, Any]]:
        return [r for r in api.records(store, "drafts") if r["status"] == "local_active"]

    def listed(st: Any, store: AdminStore, document: dict[str, Any]) -> dict[str, Any]:
        added = {r["definition"]["id"]: r["definition"]["experimentNumber"] for r in library(store)}
        rows = []
        for c in document["candidates"]:
            number = added.get(f"pdf-{document['sha256'][:12]}-{c['index']}")
            if number is None and document["sha256"] == HANDBOOK_SHA256:
                number = c["experimentNumber"]
            rows.append(
                {
                    "index": c["index"],
                    "title": (c["title"] or document["name"])[:300],
                    "pages": [max(1, p) for p in c["pageRange"]],
                    "libraryNumber": number or None,
                }
            )
        body = {
            "id": document["id"],
            "name": document["name"],
            "pageCount": document["pageCount"],
            "practicals": rows,
            "readers": [r.name for r in services(st)],
        }
        return api.checked(st, "api-practical-document", body)

    def chosen(document: dict[str, Any], index: int) -> tuple[dict[str, Any], dict[int, str]]:
        candidates = document["candidates"]
        if not 0 <= index < len(candidates):
            raise ApiError(404, "not_found", "Not found")
        candidate = candidates[index]
        first, last = candidate["pageRange"]
        return candidate, {p: document["pages"][p - 1] for p in range(max(1, first), last + 1)}

    def preview(
        st: Any, store: AdminStore, document: dict[str, Any], index: int, plan: dict[str, Any]
    ) -> dict[str, Any]:
        """Builds the definition, translating only text that has no translation yet."""
        candidate, _ = chosen(document, index)
        records = api.records(store, "drafts")
        own = f"pdf-{document['sha256'][:12]}-{index}"
        taken = {
            r["definition"]["experimentNumber"] for r in records if r["definition"]["id"] != own
        }
        number = next(
            (n for n in range(LAST_BUNDLED_PRACTICAL + 1, MAX_NUMBER + 1) if n not in taken), None
        )
        if number is None:
            raise ApiError(409, "duplicate_practical", "The library is full")

        def build(say: Callable[[str], dict[str, str]]) -> dict[str, Any]:
            try:
                return build_definition(plan, candidate, number=number, document=document, say=say)
            except TooManyInstruments as exc:
                raise ApiError(
                    422, "extraction_failed", "This practical uses too many instruments"
                ) from exc

        words: dict[str, str] = plan.setdefault("sinhala", {})
        needed: list[str] = []

        def collect(text: str) -> dict[str, str]:
            needed.append(text)
            return {"en": text, "si": words.get(text, text)}

        build(collect)
        missing = [t for t in dict.fromkeys(needed) if t not in words]
        if missing:
            words.update(translate(missing, services(st)))
        definition = build(lambda text: {"en": text, "si": words.get(text, text)})
        done = sum(t in words for t in set(needed))
        body = {
            "documentId": document["id"],
            "index": index,
            "definition": definition,
            "questions": questions(plan, bool(candidate.get("syllabusUnit"))),
            "evidence": evidence(plan)[:400],
            "readers": plan["readers"],
            "checks": report(plan),
            "sameAs": same_practical(
                candidate["title"] or "",
                candidate["experimentNumber"] if document["sha256"] == HANDBOOK_SHA256 else None,
            ),
            "sinhala": "english"
            if not done
            else ("translated" if done == len(set(needed)) else "partly"),
        }
        issues = semantic_issues(definition)
        if issues:
            raise ApiError(
                422,
                "extraction_failed",
                "This practical could not be prepared",
                details={"issues": ", ".join(issues)},
            )
        return api.checked(st, "api-practical-preview", body)

    # ------------------------------------------------------------------ document
    @app.post("/admin/dev/practical-documents", status_code=201)
    async def upload(request: Request, filename: str = "") -> dict[str, Any]:
        st, store, audit_store = guarded(request)
        require_content_type(request, "application/pdf")
        data = await read_limited(request, st.settings.admin_max_upload_bytes)
        sha = hashlib.sha256(data).hexdigest()
        with _lock:
            known = next((d for d in api.records(store, "imports") if d["sha256"] == sha), None)
        if known:  # the same file again: carry on where it was
            return listed(st, store, known)
        try:
            check_signature(data)
            doc = await run_in_threadpool(
                extract_text,
                data,
                max_pages=st.settings.admin_max_pages,
                timeout_seconds=st.settings.admin_extract_timeout_seconds,
            )
        except DocumentRejected as rejected:
            raise ApiError(rejected.status, rejected.code, rejected.message) from rejected

        def prepare() -> dict[str, Any]:
            found = extract_practicals(doc.pages) or extract_single(doc.pages)
            lines = document_lines(doc.pages)
            texts = [
                "\n".join(ln.text for ln in lines if ln.page == n) or raw
                for n, raw in enumerate(doc.pages, start=1)
            ]
            with _lock, storage_errors():
                store.save_upload(data)
                record = store.create(
                    "imports",
                    {
                        "id": new_id(),
                        "name": safe_display_name(filename),
                        "sha256": sha,
                        "pageCount": doc.page_count,
                        "pages": texts,
                        "candidates": [
                            {**c.as_dict(), "index": i} for i, c in enumerate(found[:200])
                        ],
                        "plans": {},
                    },
                )
            api.audit(
                audit_store,
                "practical.document_read",
                "imports",
                record["id"],
                pages=doc.page_count,
            )
            return record

        return listed(st, store, await run_in_threadpool(prepare))

    @app.get("/admin/dev/practical-documents")
    def documents(request: Request) -> list[dict[str, Any]]:
        st, store, _ = guarded(request)
        return [listed(st, store, d) for d in api.records(store, "imports")]

    # ------------------------------------------------------------------ one practical
    @app.post("/admin/dev/practicals/read")
    async def read(request: Request) -> dict[str, Any]:
        st, store, _ = guarded(request)
        req = await api.read_json(request, "api-practical-read-request", ReadRequest)
        document = api.load(store, "imports", req.documentId)
        candidate, pages = chosen(document, req.index)

        def work() -> dict[str, Any]:
            plan = document["plans"].get(str(req.index))
            if req.answers is not None and not current_plan(plan):
                raise ApiError(409, "review_transition_invalid", "Preview the practical first")
            if req.answers is None or plan is None:
                made, used = read_practical(candidate, pages, services(st))
                if made is None:
                    raise ApiError(
                        422,
                        "extraction_failed",
                        "No procedure with at least two steps was found in this practical",
                    )
                plan = {**made, "readers": used}
            else:
                apply_answers(plan, req.answers)
            body = preview(st, store, document, req.index, plan)
            with _lock, storage_errors():
                current = api.load(store, "imports", req.documentId)
                store.update(
                    "imports",
                    req.documentId,
                    current["version"],
                    lambda d: {**d, "plans": {**d["plans"], str(req.index): plan}},
                )
            return body

        return await run_in_threadpool(work)

    @app.post("/admin/dev/practicals/add", status_code=201)
    async def add(request: Request) -> dict[str, Any]:
        st, store, audit_store = guarded(request)
        req = await api.read_json(request, "api-practical-add-request", AddRequest)
        document = api.load(store, "imports", req.documentId)
        plan = document["plans"].get(str(req.index))
        if not current_plan(plan):
            raise ApiError(409, "review_transition_invalid", "Preview the practical first")

        def work() -> dict[str, Any]:
            with _lock:
                body = preview(st, store, document, req.index, plan)
                if body["questions"]:
                    raise ApiError(
                        409,
                        "review_transition_invalid",
                        "Answer the open questions first",
                        details={"open": len(body["questions"])},
                    )
                definition = body["definition"]
                old = next(
                    (
                        r
                        for r in api.records(store, "drafts")
                        if r["definition"]["id"] == definition["id"]
                    ),
                    None,
                )
                record = {
                    "definition": definition,
                    "status": "local_active",
                    "review": {
                        "reviewer": "Previewed and added from a PDF on this computer",
                        "date": now_iso(),
                    },
                }
                with storage_errors():
                    if old is None:
                        saved = store.create("drafts", record)
                    else:
                        revision = old["definition"]["revision"] + 1
                        number = old["definition"]["experimentNumber"]
                        again = {**definition, "revision": revision, "experimentNumber": number}
                        saved = store.update(
                            "drafts",
                            old["id"],
                            old["version"],
                            lambda _old: {**record, "definition": again},
                        )
                api.audit(
                    audit_store,
                    "practical.added_from_pdf",
                    "simulation",
                    saved["id"],
                    number=saved["definition"]["experimentNumber"],
                    readers=", ".join(plan["readers"]),
                )
            return api.checked(st, "api-teaching-record", api.public(saved))

        return await run_in_threadpool(work)

    # ------------------------------------------------------------------ knowledge
    @app.post("/admin/dev/knowledge/documents", status_code=201)
    async def knowledge(request: Request) -> dict[str, Any]:
        """Adds the document to what the assistant can cite, and starts using it. The earlier
        version stays available, so this can be undone from the knowledge page."""
        st, store, _ = guarded(request)
        _, records = api.guard(request)
        req = await api.read_json(request, "api-knowledge-document-request", DocumentRequest)
        document = api.load(store, "imports", req.documentId)

        def work() -> dict[str, Any]:
            builds = api.records(records, "knowledge")
            try:
                version, report = build_document_version(st.knowledge, document)
                if report["checkPassed"]:
                    activate(st.knowledge, version.knowledge_version)
            except FeedError as exc:
                raise ApiError(409, exc.code, exc.message) from exc
            live = report["checkPassed"]
            with storage_errors():
                if live:
                    for b in builds:
                        if b["status"] == "active":
                            records.update(
                                "knowledge",
                                b["id"],
                                b["version"],
                                lambda r: {**r, "status": "superseded"},
                            )
                record = records.create(
                    "knowledge",
                    {"id": new_id(), "status": "active" if live else "staged", **report},
                )
            api.audit(
                records,
                "knowledge.document_added",
                "knowledge",
                record["id"],
                knowledgeVersion=version.knowledge_version,
                newChunks=report["newChunks"],
                documentName=document["name"],
            )
            return api.checked(st, "api-admin-knowledge-build", api.public(record))

        return await run_in_threadpool(work)

    # ------------------------------------------------------------------ students
    @app.get("/practicals")
    def practicals(request: Request) -> list[dict[str, Any]]:
        """Practicals added to the library. Read-only and the same for everyone."""
        st = state(request)
        store = teaching_store(st.settings)
        found = [r["definition"] for r in library(store)][: MAX_NUMBER - LAST_BUNDLED_PRACTICAL]
        found.sort(key=lambda d: d["experimentNumber"])
        return api.checked(st, "api-published-practicals", found)
