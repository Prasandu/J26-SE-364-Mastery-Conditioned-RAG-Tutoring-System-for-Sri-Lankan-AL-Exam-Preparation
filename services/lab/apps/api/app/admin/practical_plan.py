"""From the text of one practical in a PDF to a runnable, data-only practical.

1. A reader (AI) proposes a plan: instruments, samples, tests, steps and observations, each with
   the exact words it came from. Without AI, the section headings give a simpler plan.
2. This module checks every item. A step counts only if its quote is on that page and it contains
   no number that is missing from the page. An observation counts only if it is quoted.
3. What failed goes to the other reader: a better quote for a step, an independent answer for an
   observation. Two services giving the same observation settle it, and it is marked as such.
4. `practical_checks` compares instruments, actions and looks with the instrument register, the
   document's own words and the outside reference. A service that did not write the plan then
   looks for mistakes; it can only raise questions.
5. Anything still open becomes a short question for the person adding the practical.

The reader never decides a result: the finished definition is ordinary data that the same
deterministic engine runs for every other practical.
"""

import re
import unicodedata
from collections.abc import Callable
from typing import Any

from app.admin.ai_reader import Reader, ReaderFailed
from app.admin.practical_checks import (
    COLOURS,
    EFFECTS,
    KINDS,
    MAX_KINDS,
    SECOND_COLOUR,
    USUAL,
    VISUALS,
    can_do,
    check_observations,
    complete_bench,
    is_vessel,
    kinds_in,
    label,
    log,
    settle_instruments,
    settle_step,
    shown_visuals,
    tidy_look,
    wet,
)

FORMS = ("solution", "solid", "metal", "gas")
MAX_STEPS, MAX_TESTS, MAX_SAMPLES = 16, 6, 8
#: Plans saved by an older version of these checks must be read again.
PLAN_FORMAT = 2

#: The main action of a printed sentence, most specific first. Used only without an AI service.
EFFECT_WORDS: tuple[tuple[re.Pattern[str], str], ...] = tuple(
    (re.compile(pattern), effect)
    for pattern, effect in (
        (r"\btitrate", "titrate"),
        (r"\bweigh\b", "weigh"),
        (r"\belectroly[sz]e", "electrolyse"),
        (r"\bdistill?\b", "distil"),
        (r"\bfilter (?:the|it|off|through)\b", "filter"),
        (r"\bseparate the\b", "separate"),
        (r"\b(?:heat|warm|boil)\b", "heat"),
        (r"\bcool\b", "cool"),
        (r"\b(?:shake|stir|mix|swirl)\b", "mix"),
        (r"\bobserve\b", "observe"),
        (r"\b(?:record|measure)\b", "measure"),
        (r"\bnote\b", "observe"),
        (r"\b(?:pour|transfer)\b", "pour"),
        (r"\badd\b", "add"),
    )
)

READ = (
    "You turn ONE chemistry practical from a laboratory guide into steps for a virtual bench for "
    "A/L students. Use ONLY the page texts given. Never invent an amount, chemical, hazard or "
    "observation. Reply with one JSON object and nothing else:\n"
    '{"unitNumber": number|null, "unitTitle": string|null, "background": [exact sentences],\n'
    ' "instruments": [{"kind": KIND|"other", "name": string}],\n'
    ' "samples": [{"name": string, "colour": COLOUR, "form": FORM}],\n'
    ' "tests": [{"name": string, "steps": [{"title": string, "instruction": string, '
    '"instrument": KIND, "target": KIND|null, "effect": EFFECT, "quote": string, '
    '"page": number}]}],\n'
    ' "readings": [{"name": string, "unit": string, "instrument": KIND, "test": number, '
    '"step": number, "example": number, "decimals": number}],\n'
    ' "observations": [{"sample": number, "test": number, "text": string, '
    '"solutionColour": COLOUR, "secondColour": COLOUR|null, "visual": VISUAL, '
    '"quote": string|null, "page": number|null}]}\n'
    "samples: the things compared (for example each salt or each metal); one sample if nothing is "
    f"compared; at most {MAX_SAMPLES}. tests: the different reagents or procedures tried on every "
    f"sample; one test if there is a single procedure; at most {MAX_TESTS}. Each test has 2 to "
    f"{MAX_STEPS} steps in the order of the guide. One action per step. title: 2 to 6 words. "
    "instruction: one or two short sentences with the amounts from the guide. quote: the exact "
    "words of the guide for that step, copied. instrument: what the student picks up; target: the "
    "vessel it acts on. Give one observation for EVERY pair of sample and test, numbered from 0. "
    "Quote the guide when it states the observation; when it does not, give the well established "
    "school observation with quote null. secondColour is the colour of the solid, metal coating, "
    "upper layer or gas, and only for those visuals. readings: values the student must read from "
    "an instrument, with a realistic example value; at most 6; empty if none.\n"
    "instruments: every item of equipment in the guide, with the guide's own name for it. Choose "
    "the KIND that IS that instrument, never one that only looks similar; if there is none, use "
    '"other". A cathode ray tube is cathode_tube, never a bottle; a switch is switch. Use the '
    "same kinds in the steps. EFFECT switch_on / switch_off: closing / opening a switch or "
    "starting / stopping a current. place_near: holding something (a magnet, a charged plate, "
    "damp litmus) close to something else. heat and cool are only for real heating and cooling; "
    "prepare is for setting up or adjusting. VISUAL: glow, shadow, wheel_turns and beam_bends "
    "are for a cathode ray tube, flame for a flame test; secondColour is then the colour of the "
    "glow or flame and solutionColour is clear. Describe only what is really seen.\n"
    f"KIND: {' '.join(KINDS)}\nCOLOUR: {' '.join(COLOURS)}\nVISUAL: {' '.join(VISUALS)}\n"
    f"EFFECT: {' '.join(EFFECTS)}\nFORM: {' '.join(FORMS)}"
)
CLEAR = (
    "You check unclear points of ONE chemistry practical against the page texts given. Reply with "
    'one JSON object and nothing else: {"steps": [{"id": string, "instruction": string, "quote": '
    'string, "page": number}], "observations": [{"id": string, "text": string, '
    '"solutionColour": COLOUR, "secondColour": COLOUR|null, "visual": VISUAL, "quote": '
    'string|null, "page": number|null}]}\n'
    "steps: find the exact words of the guide for that step and copy them as quote; correct the "
    "instruction so that it has only amounts from the guide. Leave a step out if the guide does "
    "not contain it. observations: decide yourself what is seen at the end for that sample and "
    "test. Quote the guide if it says so; otherwise give the well established school observation "
    "with quote null. Leave it out if you are not certain.\n"
    f"COLOUR: {' '.join(COLOURS)}\nVISUAL: {' '.join(VISUALS)}"
)
REVIEW = (
    "You are the second pair of eyes for ONE chemistry practical that is about to be shown to A/L "
    "students on a virtual bench. Compare the draft with the page texts and with established "
    "school chemistry. Report ONLY real mistakes: a wrong instrument, an action that is not what "
    "the guide says, steps in the wrong order, or an observation that is scientifically wrong. Do "
    "not report style, missing detail or wording. Reply with one JSON object and nothing else: "
    '{"flags": [{"id": string, "problem": string}]}\n'
    "id: the id of the draft step or observation. problem: one short plain sentence that says "
    "what is wrong and what is right. At most 6; an empty list if the draft is right."
)
TRANSLATE = (
    "Translate each English laboratory text to clear Sinhala for A/L students. Keep chemical "
    "formulae, numbers, units and experiment numbers exactly as they are. Reply with one JSON "
    'object and nothing else: {"texts": [the translations, in the same order]}'
)


# ------------------------------------------------------------------ checking against the PDF
def _squash(text: str) -> str:
    """Letters and digits only, so line breaks and spacing in a PDF do not matter."""
    return re.sub(r"[^\w]", "", unicodedata.normalize("NFKC", text).casefold()).replace("_", "")


def _numbers(text: str) -> set[str]:
    found = re.findall(r"\d+(?:\.\d+)?", unicodedata.normalize("NFKC", text))
    return {n.rstrip("0").rstrip(".") if "." in n else n for n in found}


def find_quote(quote: Any, page: Any, pages: dict[int, str]) -> int | None:
    """The page that holds these words: the named page first, then the rest of the practical."""
    wanted = _squash(quote) if isinstance(quote, str) else ""
    if len(wanted) < 8:
        return None
    order = [page, *pages] if page in pages else list(pages)
    return next((p for p in order if wanted in _squash(pages[p])), None)


def _text(value: Any, limit: int = 1500) -> str:
    return re.sub(r"\s+", " ", value).strip()[:limit] if isinstance(value, str) else ""


def _choice(value: Any, options: Any, default: str) -> str:
    return value if isinstance(value, str) and value in options else default


def _rows(value: Any) -> list[dict[str, Any]]:
    return [x for x in value if isinstance(x, dict)] if isinstance(value, list) else []


def _index(value: Any, size: int) -> int | None:
    return value if isinstance(value, int) and 0 <= value < size else None


def _look(row: dict[str, Any]) -> dict[str, Any]:
    visual = _choice(row.get("visual"), VISUALS, "none")
    second = _choice(row.get("secondColour"), COLOURS, "white") if visual in SECOND_COLOUR else None
    return {
        "text": _text(row.get("text")),
        "colour": _choice(row.get("solutionColour"), COLOURS, "clear"),
        "solid": second,
        "visual": visual,
    }


# ------------------------------------------------------------------ plan
def _check_step(row: dict[str, Any], pages: dict[int, str]) -> tuple[str | None, int | None]:
    """(quote, page) when the step is really in the document, otherwise (None, page or None)."""
    page = find_quote(row.get("quote"), row.get("page"), pages)
    instruction = _text(row.get("instruction"))
    if page is None or not instruction or not _numbers(instruction) <= _numbers(pages[page]):
        return None, page
    return _text(row["quote"], 900), page


def plan_from_reader(raw: dict[str, Any], pages: dict[int, str]) -> dict[str, Any] | None:
    """Cleans and checks a reader's answer; None when it has no usable procedure."""
    tests: list[dict[str, Any]] = []
    for t, test in enumerate(_rows(raw.get("tests"))[:MAX_TESTS]):
        steps = []
        for s, row in enumerate(_rows(test.get("steps"))[:MAX_STEPS]):
            effect = _choice(row.get("effect"), EFFECTS, "prepare")
            tool = _choice(row.get("instrument"), KINDS, "") or None
            instruction = _text(row.get("instruction"))
            if not instruction:
                continue
            quote, page = _check_step(row, pages)
            steps.append(
                {
                    "id": f"t{t + 1}-s{s + 1}",
                    "title": _text(row.get("title"), 90) or _short(instruction),
                    "instruction": instruction,
                    "tool": tool,
                    "target": _choice(row.get("target"), KINDS, "") or None,
                    "effect": effect,
                    "quote": quote,
                    "page": page,
                    "basis": "document" if quote else None,
                }
            )
        if len(steps) >= 2:
            tests.append(
                {"name": _text(test.get("name"), 200) or f"Procedure {t + 1}", "steps": steps}
            )
    if not tests:
        return None
    samples = [
        {
            "name": _text(s.get("name"), 200),
            "colour": _choice(s.get("colour"), COLOURS, "clear"),
            "form": _choice(s.get("form"), FORMS, "solution"),
        }
        for s in _rows(raw.get("samples"))[:MAX_SAMPLES]
        if _text(s.get("name"))
    ] or [{"name": "Reaction mixture", "colour": "clear", "form": "solution"}]
    given: dict[tuple[int, int], dict[str, Any]] = {}
    for row in _rows(raw.get("observations")):
        pair = _index(row.get("sample"), len(samples)), _index(row.get("test"), len(tests))
        if pair[0] is not None and pair[1] is not None and _text(row.get("text")):
            given.setdefault((pair[0], pair[1]), row)
    observations = []
    for s, sample in enumerate(samples):
        for t, _test in enumerate(tests):
            row = given.get((s, t), {})
            page = find_quote(row.get("quote"), row.get("page"), pages)
            observations.append(
                {
                    "id": f"o{s + 1}-{t + 1}",
                    "sample": s,
                    "test": t,
                    **_look({"solutionColour": sample["colour"], **row}),
                    "quote": _text(row.get("quote"), 900) if page else None,
                    "page": page,
                    "basis": "document" if page else None,
                }
            )
    readings = []
    for row in _rows(raw.get("readings"))[:6]:
        which = _index(row.get("test"), len(tests))
        at = _index(row.get("step"), len(tests[which]["steps"])) if which is not None else None
        example = row.get("example")
        if which is None or at is None or not _text(row.get("name")) or isinstance(example, bool):
            continue
        if not isinstance(example, int | float) or not -1e6 < example < 1e6:
            continue
        readings.append(
            {
                "name": _text(row["name"], 200),
                "unit": _text(row.get("unit"), 20),
                "tool": _choice(row.get("instrument"), KINDS, tests[which]["steps"][at]["tool"]),
                "step": tests[which]["steps"][at]["id"],
                "example": round(float(example), 4),
                "decimals": min(4, max(0, d)) if isinstance(d := row.get("decimals"), int) else 2,
            }
        )
    number = raw.get("unitNumber")
    said = raw.get("background")
    background = [
        _text(x, 700)
        for x in (said if isinstance(said, list) else [])
        if find_quote(x, None, pages)
    ]
    return {
        "unitNumber": number if isinstance(number, int) and 1 <= number <= 20 else None,
        "unitTitle": _text(raw.get("unitTitle"), 200) or None,
        "background": " ".join(background)[:2500],
        "named": [
            (kind, _text(i.get("name"), 200) or label(kind))
            for i in _rows(raw.get("instruments"))[:40]
            if (kind := _choice(i.get("kind"), KINDS, "other")) != "other" or _text(i.get("name"))
        ],
        "samples": samples,
        "tests": tests,
        "observations": observations,
        "readings": readings,
    }


def _short(text: str) -> str:
    words = re.split(r"[.;:,]", text)[0].split()
    return " ".join(words[:7])


MAIN_VESSELS = ("conical_flask", "test_tube", "boiling_tube", "beaker", "round_flask", "crucible")


def plan_from_sections(candidate: dict[str, Any], pages: dict[int, str]) -> dict[str, Any] | None:
    """A plain plan from the printed procedure alone, used when no AI service answers."""
    fields = candidate["fields"]
    items = [_text(i) for i in fields["procedure"] if _text(i)]
    if len(items) == 1:
        items = [s for s in re.split(r"(?<=[.;])\s+(?=[A-Z])", items[0]) if s]
    if len(items) < 2:
        return None
    while len(items) > MAX_STEPS:  # join the shortest neighbours until the procedure fits
        at = min(range(len(items) - 1), key=lambda i: len(items[i]) + len(items[i + 1]))
        items[at : at + 2] = [f"{items[at]} {items[at + 1]}"]
    there = list(dict.fromkeys(k for r in [*fields["apparatus"], *items] for k in kinds_in(r)))
    tube = "cathode_tube" if "cathode_tube" in there else None
    main = tube or next((k for k in MAIN_VESSELS if k in there), None)
    steps = []
    for n, item in enumerate(items):
        low = item.casefold()
        effect = next((e for word, e in EFFECT_WORDS if word.search(low)), "prepare")
        named = kinds_in(item)
        able = [k for k in named if k != main and can_do(k, effect)]
        usual = [k for k in USUAL.get(effect, ()) if k in there]
        tool = next(iter([*able, *usual]), main)
        page = find_quote(item[:200], None, pages) or candidate["pageRange"][0]
        steps.append(
            {
                "id": f"t1-s{n + 1}",
                "title": _short(item),
                "instruction": item,
                "tool": tool,
                "target": main if tool != main else None,
                "effect": effect,
                "quote": item[:900],
                "page": page,
                "basis": "document",
            }
        )
    seen = " ".join(_text(o) for o in fields["observations"])[:1500]
    return {
        "unitNumber": None,
        "unitTitle": None,
        "background": "",
        "named": [(k, label(k)) for k in there],
        "samples": [{"name": "Reaction mixture", "colour": "clear", "form": "solution"}],
        "tests": [{"name": "Procedure", "steps": steps}],
        "observations": [
            {
                "id": "o1-1",
                "sample": 0,
                "test": 0,
                "text": seen,
                "colour": "clear",
                "solid": None,
                "visual": "none",
                # The words may be printed, but how it looks on the bench still has to be chosen.
                "quote": None,
                "page": None,
                "basis": None,
            }
        ],
        "readings": [],
    }


def _open_items(plan: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    steps = [s for t in plan["tests"] for s in t["steps"] if s["basis"] is None]
    return steps, [o for o in plan["observations"] if o["basis"] is None]


def clear_open_items(plan: dict[str, Any], reader: Reader, pages: dict[int, str]) -> bool:
    """Asks a second service about what the first one could not support from the document."""
    steps, observations = _open_items(plan)
    if not steps and not observations:
        return False
    answer = reader.ask(
        CLEAR,
        {
            "pages": [{"page": p, "text": t} for p, t in pages.items()],
            "steps": [{"id": s["id"], "instruction": s["instruction"]} for s in steps],
            # The first answer is deliberately not shown: agreement must be independent.
            "observations": [
                {
                    "id": o["id"],
                    "sample": plan["samples"][o["sample"]]["name"],
                    "test": plan["tests"][o["test"]]["name"],
                }
                for o in observations
            ],
        },
    )
    found = {r.get("id"): r for r in _rows(answer.get("steps"))}
    for step in steps:
        row = found.get(step["id"])
        if row:
            quote, page = _check_step(row, pages)
            if quote:
                step.update(
                    instruction=_text(row["instruction"]), quote=quote, page=page, basis="document"
                )
    seen = {r.get("id"): r for r in _rows(answer.get("observations"))}
    for o in observations:
        row = seen.get(o["id"])
        if not row or not _text(row.get("text")):
            continue
        look = _look(row)
        tidy_look(plan, o["test"], look)
        page = find_quote(row.get("quote"), row.get("page"), pages)
        if page:
            o.update(look, quote=_text(row["quote"], 900), page=page, basis="document")
        elif o["text"] and all(look[k] == o[k] for k in ("colour", "solid", "visual")):
            o["basis"] = "ai"
    return True


# ------------------------------------------------------------------ questions and answers
def _step_question(step: dict[str, Any]) -> dict[str, Any]:
    issue = step.get("issue")
    unsure = step["basis"] is None
    fields: list[dict[str, Any]] = []
    if issue and issue["code"] != "second_reader":
        part = issue["part"]
        fits = [
            k for k in KINDS if (is_vessel(k) if part == "target" else can_do(k, step["effect"]))
        ]
        fields.append(
            {"name": "kind" if part == "tool" else "target", "value": "", "options": fits}
        )
    if unsure or (issue and issue["code"] == "second_reader"):
        if issue and issue["code"] == "second_reader":
            fits = [k for k in KINDS if can_do(k, step["effect"])]
            fields.append({"name": "kind", "value": step["tool"] or "", "options": fits})
        fields.append({"name": "text", "value": step["instruction"], "options": None})
    fields.append({"name": "keep", "value": "yes", "options": ["yes", "no"]})
    reason = (
        {"code": issue["code"], "detail": issue["detail"]}
        if issue
        else {"code": "not_in_pdf", "detail": ""}
    )
    return {
        "id": step["id"],
        "kind": "step" if unsure else "instrument",
        "about": step["title"] if unsure else f"{step['title']}: {step['instruction']}"[:600],
        "page": step["page"],
        "reason": reason,
        "fields": fields,
    }


def _observation_question(plan: dict[str, Any], o: dict[str, Any]) -> dict[str, Any]:
    names = (plan["samples"][o["sample"]]["name"], plan["tests"][o["test"]]["name"])
    issue = o.get("issue")
    value = {**o, **(issue or {}).get("suggest", {})}
    visuals = shown_visuals(plan, o["test"])
    kinds = {k for s in plan["tests"][o["test"]]["steps"] for k in (s["tool"], s["target"]) if k}
    liquid = wet(kinds | ({"cathode_tube"} & set(plan["instruments"])))
    fields: list[dict[str, Any]] = [{"name": "text", "value": o["text"], "options": None}]
    if liquid:
        fields.append({"name": "colour", "value": value["colour"], "options": list(COLOURS)})
    if len(visuals) > 1:
        fields.append({"name": "visual", "value": value["visual"], "options": visuals})
        if SECOND_COLOUR & set(visuals):
            solid = value["solid"] or "white"
            fields.append({"name": "solid", "value": solid, "options": list(COLOURS)})
    reason = (
        {"code": issue["code"], "detail": issue["detail"]}
        if issue
        else {"code": "not_printed", "detail": ""}
    )
    return {
        "id": o["id"],
        "kind": "observation",
        "about": " · ".join(names),
        "page": o["page"],
        "reason": reason,
        "fields": fields,
    }


def questions(plan: dict[str, Any], unit_known: bool) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    if not unit_known and plan["unitNumber"] is None:
        numbers = [str(n) for n in range(1, 15)]
        out.append(
            {
                "id": "unit",
                "kind": "unit",
                "about": "",
                "page": None,
                "reason": None,
                "fields": [{"name": "number", "value": "", "options": numbers}],
            }
        )
    steps = [s for t in plan["tests"] for s in t["steps"]]
    out += [_step_question(s) for s in steps if s["basis"] is None or s.get("issue")]
    out += [
        _observation_question(plan, o)
        for o in plan["observations"]
        if o["basis"] is None or o.get("issue")
    ]
    return out


def apply_answers(plan: dict[str, Any], answers: dict[str, dict[str, str]]) -> None:
    """Takes the person's answers. Unknown ids are ignored; an empty text stays a question."""
    unit = answers.get("unit", {}).get("number", "")
    if unit.isdigit() and 1 <= int(unit) <= 20:
        plan["unitNumber"] = int(unit)
    for step in [s for t in plan["tests"] for s in t["steps"]]:
        given = answers.get(step["id"])
        if not given or (step["basis"] is not None and not step.get("issue")):
            continue
        if given.get("keep") == "no":
            step["basis"] = "removed"
            continue
        issue = step.get("issue")
        if issue:
            kind, target = given.get("kind", ""), given.get("target", "")
            if can_do(kind, step["effect"]):
                step["tool"] = kind
            elif target in KINDS and issue.get("part") == "target":
                step["target"] = target
            elif issue["code"] != "second_reader":
                continue  # still no instrument: keep asking
            if step["target"] == step["tool"]:
                step["target"] = None
            step.pop("issue")
            for used in (step["tool"], step["target"]):
                if used:
                    plan["instruments"].setdefault(used, label(used))
        if _text(given.get("text")) and _text(given["text"]) != step["instruction"]:
            step.update(instruction=_text(given["text"]), basis="teacher")
        elif step["basis"] is None and _text(given.get("text")):
            step["basis"] = "teacher"
    for o in plan["observations"]:
        given = answers.get(o["id"])
        if given and _text(given.get("text")) and (o["basis"] is None or o.get("issue")):
            row = {
                "text": given["text"],
                "solutionColour": given.get("colour"),
                "secondColour": given.get("solid"),
                "visual": given.get("visual"),
            }
            look = _look(row)
            tidy_look(plan, o["test"], look)
            o.pop("issue", None)
            o.update(look, basis="teacher")
    for test in plan["tests"]:
        kept = [s for s in test["steps"] if s["basis"] != "removed"]
        if len(kept) >= 2:
            test["steps"] = kept
        else:  # a procedure needs two steps: keep asking instead of breaking the practical
            for s in test["steps"]:
                if s["basis"] == "removed":
                    s["basis"] = None


def evidence(plan: dict[str, Any]) -> list[dict[str, Any]]:
    rows = [
        {
            "about": s["instruction"][:600],
            "quote": s["quote"],
            "page": s["page"],
            "basis": s["basis"],
        }
        for t in plan["tests"]
        for s in t["steps"]
        if s["basis"]
    ]
    rows += [
        {
            "about": o["text"][:600],
            "quote": f"{o['reference']['text']} ({o['reference']['title']})"[:1000]
            if o["basis"] == "reference"
            else o["quote"],
            "page": o["page"],
            "basis": o["basis"],
        }
        for o in plan["observations"]
        if o["basis"]
    ]
    for row in rows:
        if row["basis"] == "teacher":
            row["quote"] = None
    return rows


# ------------------------------------------------------------------ definition
UNIT = re.compile(r"(\d{1,2})\s*[-–—:]\s*(.+)$")
GENERIC = {
    "safety": "No precautions are printed for this practical. Follow your teacher's instructions.",
    "chemicals": "The document does not list the chemicals separately.",
    "preLab": "What do you expect to observe, and why?",
    "postLab": "Explain your observation.",
}


class TooManyInstruments(ValueError):
    """The steps use more instruments than one bench can hold."""


def build_definition(
    plan: dict[str, Any],
    candidate: dict[str, Any],
    *,
    number: int,
    document: dict[str, Any],
    say: Callable[[str], dict[str, str]],
) -> dict[str, Any]:
    """The finished practical. `say` gives the English text with its Sinhala translation."""
    used = [s for t in plan["tests"] for s in t["steps"]]
    # While a question about it is open, a step is drawn with a stand-in; it cannot be added.
    stand_in = next(iter(plan["instruments"]), "beaker")
    kinds: dict[str, str] = {}
    for step in used:
        for kind in (step["tool"] or stand_in, step["target"]):
            if kind:
                kinds.setdefault(kind, plan["instruments"].get(kind, label(kind)))
    if len(kinds) > MAX_KINDS:
        raise TooManyInstruments(len(kinds))
    for kind, name in plan["instruments"].items():
        if kind in kinds:
            continue
        if len(kinds) < MAX_KINDS:
            kinds[kind] = name
        else:
            log(plan, "not_drawn", "note", name)
    fields = candidate["fields"]

    def texts(name: str, generic: str, limit: int) -> list[dict[str, str]]:
        rows = [_text(x, 900) for x in fields[name]]
        return [say(x) for x in rows if x][:limit] or [say(generic)]

    title = _text(candidate["title"], 250) or "Practical"
    printed = UNIT.search(candidate.get("syllabusUnit") or "")
    unit_number = int(printed.group(1)) if printed else plan["unitNumber"] or 1
    # A reader sometimes gives the practical's own title as the unit's.
    named = (plan["unitTitle"] or "").casefold()
    unit_title = candidate.get("syllabusUnit") or (
        f"Unit {unit_number:02d} – {plan['unitTitle']}"
        if named and named not in title.casefold() and title.casefold() not in named
        else f"Unit {unit_number:02d}"
    )
    first, last = candidate["pageRange"]
    note = f"This practical was made from “{document['name']}”, pages {first}–{last}."
    observed = plan["observations"]
    if any(o["basis"] == "ai" for o in observed):
        note += (
            " Some observations are not printed in the document: two AI services gave the same "
            "answer. Check them with your teacher."
        )
    pages_used = {o["reference"]["title"] for o in observed if o["basis"] == "reference"}
    if pages_used:
        note += (
            " Some observations are not printed in the document; they agree with "
            f"{', '.join(sorted(pages_used))}."
        )
    if plan["readings"]:
        note += " Instrument readings are example values, not measurements from the document."

    def reading(n: int, r: dict[str, Any]) -> dict[str, Any]:
        low, high = min(0.0, r["example"] * 2 - 10), max(10.0, r["example"] * 2 + 10)
        return {
            "id": f"r{n + 1}",
            "label": say(r["name"]),
            "unit": r["unit"],
            "min": low,
            "max": high,
            "decimals": r["decimals"],
            "stepId": r["step"],
            "apparatusId": r["tool"] if r["tool"] in kinds else next(iter(kinds)),
            "simulated": [{"sampleId": None, "value": r["example"]}],
        }

    kept = {s["id"] for s in used}
    readings = [reading(n, r) for n, r in enumerate(plan["readings"]) if r["step"] in kept]
    definition: dict[str, Any] = {
        "schemaVersion": "1.0.0",
        "id": f"pdf-{document['sha256'][:12]}-{candidate['index']}",
        "revision": 1,
        "experimentNumber": number,
        "title": say(title),
        "unitNumber": min(20, max(1, unit_number)),
        "unitTitle": say(unit_title[:250]),
        "template": "reaction_comparison",
        "layout": "titration" if {"burette", "conical_flask"} <= set(kinds) else "open_bench",
        "aims": texts("aims", title, 12),
        "background": say(plan["background"] or title),
        "limitations": say(note),
        "safety": texts("precautions", GENERIC["safety"], 12),
        "chemicals": texts("chemicals", GENERIC["chemicals"], 30),
        "preLab": texts("preLabQuestions", GENERIC["preLab"], 12),
        "postLab": texts("postLabQuestions", GENERIC["postLab"], 12),
        "sources": [
            {
                "title": document["name"][:300],
                "pdfPages": list(range(first, last + 1))[:30],
                "sha256": document["sha256"],
                "url": None,
            }
        ],
        "apparatus": [
            {"id": k, "kind": k, "label": say(name), "capacityCm3": None}
            for k, name in kinds.items()
        ],
        "samples": [
            {"id": f"s{n + 1}", "label": say(s["name"]), "colour": s["colour"], "form": s["form"]}
            for n, s in enumerate(plan["samples"])
        ],
        "tests": [
            {
                "id": f"t{n + 1}",
                "label": say(t["name"]),
                "steps": [
                    {
                        "id": s["id"],
                        "title": say(s["title"]),
                        "instruction": say(s["instruction"]),
                        "apparatusId": s["tool"] or stand_in,
                        **(
                            {"targetId": s["target"]}
                            if s["target"] and s["target"] != (s["tool"] or stand_in)
                            else {}
                        ),
                        "effect": s["effect"]
                        if can_do(s["tool"] or stand_in, s["effect"])
                        else "prepare",
                    }
                    for s in t["steps"]
                ],
                "temperatureRangeC": None,
            }
            for n, t in enumerate(plan["tests"])
        ],
        "outcomes": [
            {
                "sampleId": f"s{o['sample'] + 1}",
                "testId": f"t{o['test'] + 1}",
                "observation": say(o["text"] or "To be completed"),
                "solutionColour": o["colour"],
                "precipitateColour": o["solid"],
                "visual": o["visual"],
                "sourceIndexes": [0],
            }
            for o in plan["observations"]
        ],
        "concentrationsMolDm3": [],
        "translationStatus": "draft",
    }
    if readings:
        definition["readings"] = readings
    return definition


# ------------------------------------------------------------------ the whole reading
def read_practical(
    candidate: dict[str, Any], pages: dict[int, str], readers: list[Reader]
) -> tuple[dict[str, Any] | None, list[str]]:
    """(plan, names of the services used). None when the document has no usable procedure."""
    plan: dict[str, Any] | None = None
    used: list[str] = []
    data = {
        "title": candidate["title"],
        "pages": [{"page": p, "text": t[:9000]} for p, t in pages.items()],
    }
    for reader in readers:
        try:
            plan = plan_from_reader(reader.ask(READ, data), pages)
        except ReaderFailed:
            continue
        if plan:
            used.append(reader.name)
            break
    if plan is None:
        plan = plan_from_sections(candidate, pages)
    if plan is None:
        return None, used
    plan["format"] = PLAN_FORMAT
    plan["log"] = []
    fields = candidate["fields"]
    settle_instruments(plan, fields["apparatus"])
    for step in [s for t in plan["tests"] for s in t["steps"]]:
        settle_step(plan, step)
    complete_bench(plan, " ".join(pages.values()))
    check_observations(plan)
    # Only a service that did not write the plan: its agreement, or its doubt, means something.
    reviewed = None
    for reader in (r for r in readers if used and r.name not in used):
        try:
            if clear_open_items(plan, reader, pages):
                used.append(reader.name)
                check_observations(plan)
            review(plan, reader, pages)
            reviewed = reader.name
            break
        except ReaderFailed:
            continue
    if reviewed is None:
        log(plan, "no_second_reader", "note", "")
    else:
        if reviewed not in used:
            used.append(reviewed)
        log(plan, "second_reader", "ok", reviewed.capitalize())
    return plan, used


def review(plan: dict[str, Any], reader: Reader, pages: dict[int, str]) -> None:
    """A second service looks for mistakes in the finished draft. It changes nothing: each doubt
    becomes a question, and what a person or an outside reference settled is left alone."""
    steps = [s for t in plan["tests"] for s in t["steps"]]
    answer = reader.ask(
        REVIEW,
        {
            "pages": [{"page": p, "text": t[:9000]} for p, t in pages.items()],
            "draftSteps": [
                {
                    "id": s["id"],
                    "instruction": s["instruction"],
                    "instrument": plan["instruments"].get(s["tool"] or "", "?"),
                    "actsOn": plan["instruments"].get(s["target"] or ""),
                    "action": s["effect"],
                }
                for s in steps
            ],
            "draftObservations": [
                {
                    "id": o["id"],
                    "sample": plan["samples"][o["sample"]]["name"],
                    "test": plan["tests"][o["test"]]["name"],
                    "text": o["text"],
                    "solutionColour": o["colour"],
                    "secondColour": o["solid"],
                    "visual": o["visual"],
                }
                for o in plan["observations"]
            ],
        },
    )
    items = {x["id"]: x for x in [*steps, *plan["observations"]]}
    for flag in _rows(answer.get("flags"))[:6]:
        item = items.get(flag.get("id")) if isinstance(flag.get("id"), str) else None
        problem = _text(flag.get("problem"), 500)
        if item and problem and not item.get("issue") and not item.get("reference"):
            item["issue"] = {"code": "second_reader", "detail": problem, "part": "tool"}


def translate(texts: list[str], readers: list[Reader]) -> dict[str, str]:
    """English text -> Sinhala. A translation that changes a number or is not Sinhala is refused."""
    wanted = list(dict.fromkeys(t for t in texts if t))
    for reader in readers:
        if not wanted:
            break
        try:
            made = reader.ask(TRANSLATE, {"texts": wanted}).get("texts")
        except ReaderFailed:
            continue
        if not isinstance(made, list) or len(made) != len(wanted):
            continue
        good = {
            en: si.strip()[:3000]
            for en, si in zip(wanted, made, strict=True)
            if isinstance(si, str)
            and (re.search(r"[\u0d80-\u0dff]", si) or not re.search(r"[A-Za-z]{4,}", en))
            and si.strip()
            and _numbers(en) == _numbers(si)
        }
        if good:
            return good
    return {}
