"""Mastery-conditioned retrieval: add recap passages for prerequisites the student is weak in.

The normal search finds passages for the question. This step then
1. estimates the student's mastery of each concept (app.services.mastery.knowledge_tracing),
2. finds the concept the question is about (embedding match of each concept's name, and of
   its name with student keywords from concept_catalog.py, kept only when the concept's
   unit is among the units the normal search found),
3. walks that concept's prerequisites in the concept graph, and
4. for up to two weak ones, adds the best passage from the prerequisite's own unit,
so the answer can close the gap before building on it. A student with no weak concept,
or a question with no clear concept, gets exactly the normal answer.
"""

from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.concept import Concept
from app.services.mastery.knowledge_tracing import ConceptMastery, estimate_mastery
from app.services.rag.concept_catalog import CONCEPTS as CATALOG_CONCEPTS
from app.services.rag.concept_graph import PrerequisiteConcept, get_prerequisite_chain
from app.services.rag.embeddings import embed_texts
from app.services.rag.retrieval import RetrievedChunk, search_chunks

# Matching a question to a concept. From scripts/check_concept_detection.py (2027-01-01,
# 28 questions, with keywords): 27 right at 0.58-0.92, off-topic at most 0.35, and one
# calculation question whose right concept scored 0.46. Kept at 0.5 on purpose: a missed
# match only means no recap, while a wrong match would recap the wrong thing.
CONCEPT_MIN_SIMILARITY = 0.5
# Same relevance floor as the main answer (grounded_answer.MIN_SIMILARITY).
RECAP_MIN_SIMILARITY = 0.4
MAX_RECAPS = 2
# Direct prerequisites and their prerequisites; further back is rarely the real gap.
MAX_PREREQUISITE_DEPTH = 2


@dataclass(frozen=True)
class PrerequisiteRecap:
    concept_id: str
    name: str
    unit: str
    p_known: float
    passage: RetrievedChunk


# Words a student would use for each concept. Read from the catalog in code, not the
# database, so they can be improved without re-seeding.
KEYWORDS = {c.concept_id: c.keywords for c in CATALOG_CONCEPTS if c.keywords}


def _match_texts(concept: Concept) -> tuple[str, ...]:
    keywords = KEYWORDS.get(concept.concept_id)
    return (concept.name, f"{concept.name}: {keywords}") if keywords else (concept.name,)


@lru_cache(maxsize=4)
def _text_vectors(texts: tuple[str, ...]) -> dict[str, tuple[float, ...]]:
    """Concept texts change only when the graph or keywords change, so embed them once."""
    return {text: tuple(v) for text, v in zip(texts, embed_texts(list(texts)), strict=True)}


def _cosine(a: Sequence[float], b: Sequence[float]) -> float:
    # Embeddings are normalised, so the dot product is the cosine similarity.
    return sum(x * y for x, y in zip(a, b, strict=True))


def concept_similarities(
    concepts: Sequence[Concept], question_vector: Sequence[float]
) -> list[tuple[float, Concept]]:
    """Every concept with its similarity to the question, closest first. A concept scores
    the better of its name alone and its name with keywords.
    """
    vectors = _text_vectors(tuple(text for c in concepts for text in _match_texts(c)))
    scored = [(max(_cosine(question_vector, vectors[text]) for text in _match_texts(c)), c) for c in concepts]
    return sorted(scored, key=lambda pair: pair[0], reverse=True)


def detect_concept(
    concepts: Sequence[Concept], question_vector: Sequence[float], found_units: set[str]
) -> Concept | None:
    """The closest concept in a unit the search also found, if it is close enough."""
    for similarity, concept in concept_similarities(concepts, question_vector):
        if concept.unit in found_units:
            return concept if similarity >= CONCEPT_MIN_SIMILARITY else None
    return None


def weak_prerequisites(
    db: Session, concept_id: str, mastery: dict[str, ConceptMastery]
) -> list[tuple[PrerequisiteConcept, ConceptMastery]]:
    """Weak prerequisites of a concept, weakest first, nearest first on a tie."""
    weak = [
        (prerequisite, mastery[prerequisite.concept_id])
        for prerequisite in get_prerequisite_chain(db, concept_id)
        if prerequisite.depth <= MAX_PREREQUISITE_DEPTH
        and prerequisite.concept_id in mastery
        and mastery[prerequisite.concept_id].is_weak
    ]
    weak.sort(key=lambda pair: (pair[1].p_known, pair[0].depth))
    return weak[:MAX_RECAPS]


def prerequisite_recaps(
    db: Session, student_id: str, question: str, found: list[RetrievedChunk]
) -> list[PrerequisiteRecap]:
    """Recap passages for the question's weak prerequisites; empty when there are none."""
    mastery = estimate_mastery(db, student_id)
    if not any(m.is_weak for m in mastery.values()):
        return []  # nothing to close, so skip the embedding work

    concepts = db.execute(select(Concept).order_by(Concept.concept_id)).scalars().all()
    question_vector = embed_texts([question])[0]
    concept = detect_concept(concepts, question_vector, {c.unit for c in found if c.unit})
    if concept is None:
        return []

    seen = {(c.document_title, c.page_number) for c in found}
    recaps = []
    for prerequisite, concept_mastery in weak_prerequisites(db, concept.concept_id, mastery):
        passages = search_chunks(db, prerequisite.name, top_k=3, units=[prerequisite.unit])
        passage = next(
            (
                p
                for p in passages
                if p.similarity >= RECAP_MIN_SIMILARITY and (p.document_title, p.page_number) not in seen
            ),
            None,
        )
        if passage is None:
            continue
        seen.add((passage.document_title, passage.page_number))
        recaps.append(
            PrerequisiteRecap(
                concept_id=prerequisite.concept_id,
                name=prerequisite.name,
                unit=prerequisite.unit,
                p_known=concept_mastery.p_known,
                passage=passage,
            )
        )
    return recaps
