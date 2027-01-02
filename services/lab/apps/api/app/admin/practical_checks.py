"""Checks for every practical read from a PDF, before anyone can add it to the library.

Everything here is a fixed rule over two reviewed files: the instrument register (what each drawn
instrument is called, can hold and can do) and the practical reference (facts from named web
pages). A problem with one clear answer is corrected and reported; any other problem becomes a
question. AI answers pass through the same rules as everything else.
"""

import json
import re
import unicodedata
from pathlib import Path
from typing import Any

CONTENT = Path(__file__).resolve().parents[4] / "content"
_REGISTER = json.loads((CONTENT / "library/instruments.v1.json").read_text(encoding="utf-8"))
_REFERENCE = json.loads(
    (CONTENT / "validation/practical-checks.v1.json").read_text(encoding="utf-8")
)["practicals"]

INSTRUMENTS: dict[str, dict[str, Any]] = {i["kind"]: i for i in _REGISTER["instruments"]}
KINDS = list(INSTRUMENTS)
VISUALS = ["none", *(v["visual"] for v in _REGISTER["visuals"])]
_NEEDS = {v["visual"]: v["needs"] for v in _REGISTER["visuals"]}
#: Visuals with a second colour: the solid, coating, upper layer, gas, glow or flame.
SECOND_COLOUR = frozenset(v["visual"] for v in _REGISTER["visuals"] if v["secondColour"])
ANY_INSTRUMENT = frozenset(_REGISTER["anyInstrument"])
EFFECTS = [
    *_REGISTER["anyInstrument"],
    *dict.fromkeys(e for i in INSTRUMENTS.values() for e in i["does"]),
]
COLOURS = (
    "clear white pale_blue deep_blue blue green pale_green pink pale_pink purple yellow orange "
    "red brown grey pale_yellow pale_orange blood_red pale_brown dark_brown blue_green black"
).split()
MAX_KINDS = 16


def can_do(kind: str | None, effect: str) -> bool:
    return kind in INSTRUMENTS and (effect in ANY_INSTRUMENT or effect in INSTRUMENTS[kind]["does"])


def can_show(kinds: set[str], visual: str) -> bool:
    needs = _NEEDS.get(visual)
    if needs is None:
        return True
    if needs == "liquid":
        return any(INSTRUMENTS[k]["holdsLiquid"] or k == "electrode" for k in kinds)
    return bool(kinds & set(needs))


def label(kind: str | None) -> str:
    return INSTRUMENTS[kind]["name"]["en"] if kind in INSTRUMENTS else "Unknown instrument"


def is_vessel(kind: str | None) -> bool:
    return kind in INSTRUMENTS and INSTRUMENTS[kind]["role"] == "vessel"


# ------------------------------------------------------------------ words
def plain(text: str) -> str:
    """Lower case without accents, sub/superscripts, hyphens or double spaces."""
    flat = unicodedata.normalize("NFKD", text).casefold().replace("\u2212", "-")
    flat = "".join(c for c in flat if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", flat)


def _phrase(words: str) -> re.Pattern[str]:
    """Any of the `|` alternatives as whole words; a plural s is allowed."""
    options = "|".join(re.escape(w) for w in words.split("|"))
    return re.compile(rf"(?<![a-z0-9])(?:{options})(?:e?s)?(?![a-z0-9])")


_KIND_WORDS = sorted(
    ((w, kind) for kind, i in INSTRUMENTS.items() for w in i["words"]),
    key=lambda x: -len(x[0]),
)
_KIND_PATTERNS = [(_phrase(w), kind) for w, kind in _KIND_WORDS]
#: "switch on", "let it stand" and "balance the equation" name no instrument.
_VERBS = re.compile(
    r"\bswitch(?:ed|ing)? (?:it |them )?(?:on|off)\b"
    r"|\b(?:to|let|it|and|mixture|solution|tube|flask|beaker) stand\b"
    r"|\bbalance(?:d)? (?:the )?(?:chemical )?equations?\b"
)
#: Loose names, and the instruments each of them can mean.
_LOOSE: dict[str, set[str]] = {
    "flask": {"conical_flask", "round_flask", "volumetric_flask", "filter_flask"},
    "bottle": {"reagent_bottle", "stoppered_bottle", "wash_bottle", "gas_collector"},
    "tube": {"test_tube", "boiling_tube", "delivery_tube", "gas_collector", "cathode_tube"},
    "bath|hot water|warm water|cold water": {"water_bath", "ice_bath", "trough", "beaker"},
    "cup": {"calorimeter", "beaker"},
    "jar": {"gas_collector", "beaker"},
    "dish|basin|bowl": {"evaporating_dish", "watch_glass", "crucible", "trough"},
    "rod|stirrer": {"glass_rod", "electrode", "hot_plate"},
    "paper": {"test_strip", "filter_paper", "marked_paper", "white_tile", "colour_chart"},
    "wire|coil": {"wire_loop", "electrode", "induction_coil", "stopper"},
    "cell|source|supply": {"power_supply"},
    "timer|clock|watch": {"stopwatch"},
    "scale": {"balance", "beam_balance"},
    "lamp|flame|heater|stove": {"burner", "hot_plate"},
    "container|vessel": {"beaker", "conical_flask", "trough", "stoppered_bottle"},
    "cylinder": {"measuring_cylinder", "gas_collector"},
    "clip|holder": {"tube_holder", "retort_stand"},
    "chart|indicator": {"colour_chart", "test_strip", "reagent_bottle", "dropper"},
    "syringe": {"gas_syringe", "dropper", "pipette"},
    "plate|sheet|strip|foil|ribbon": {"metal_plate", "electrode", "hot_plate"},
    "tile": {"white_tile"},
    "model|ball": {"molecular_kit"},
    "meter": {"ph_meter", "voltmeter"},
}
_LOOSE_PATTERNS = [(_phrase(w), kinds) for w, kinds in _LOOSE.items()]


def kinds_in(text: str) -> list[str]:
    """The instruments a text names, in order. Longer names win: "test tube holder" is one."""
    low = _VERBS.sub(lambda m: "#" * len(m[0]), plain(text).replace("-", " "))
    found: dict[str, int] = {}
    for pattern, kind in _KIND_PATTERNS:
        for hit in pattern.finditer(low):
            found[kind] = min(found.get(kind, hit.start()), hit.start())
        low = pattern.sub(lambda m: "#" * len(m[0]), low)
    return sorted(found, key=lambda k: found[k])


def _loosely(text: str) -> set[str] | None:
    """What loose names in the text can mean; None when it has none."""
    low = plain(text).replace("-", " ")
    hits = [kinds for pattern, kinds in _LOOSE_PATTERNS if pattern.search(low)]
    return set().union(*hits) if hits else None


def _mentions(text: str, kind: str | None) -> bool:
    return kind in kinds_in(text) or kind in (_loosely(text) or set())


# ------------------------------------------------------------------ instruments and actions
#: The usual instrument for an action, used only when the practical really has it.
USUAL: dict[str, tuple[str, ...]] = {
    "titrate": ("burette",),
    "weigh": ("balance", "beam_balance"),
    "heat": ("burner", "water_bath", "hot_plate"),
    "cool": ("ice_bath", "trough"),
    "filter": ("filter_flask", "funnel", "filter_paper"),
    "mix": ("glass_rod",),
    "electrolyse": ("power_supply",),
    "separate": ("separating_funnel",),
    "distil": ("condenser",),
    "add": ("dropper", "spatula", "pipette", "measuring_cylinder", "reagent_bottle"),
    "pour": ("measuring_cylinder", "beaker", "reagent_bottle"),
    "switch_on": ("switch", "power_supply", "induction_coil"),
    "switch_off": ("switch", "power_supply", "induction_coil"),
    "place_near": ("magnet", "metal_plate", "test_strip"),
}
#: Actions that can be done with one instrument only, even when the document does not name it.
IMPLIED = {"titrate": ["burette"], "weigh": ["balance"]}
_SWITCH_OFF = re.compile(
    r"\b(?:open|turn off|put off) the switch|\bswitch(?:ed)? off\b|\bstop the current"
)
_SWITCH_ON = re.compile(
    r"\b(?:close|turn on|press|put on) the switch|\bswitch(?:ed)? on\b"
    r"|\b(?:allow|let|pass) (?:the |a )?current"
)
_NEAR = re.compile(r"\b(?:hold|bring|place|keep|move)\b.*\b(?:near|close to|closer|towards)\b")
_ARRANGE = re.compile(
    r"\b(?:allow|leave|let)\b.*\bcool|\b(?:adjust|arrange|assemble|change|clamp|connect|fix|fit|insert|move|open|place|put|"
    r"reverse|rotate|set|tilt|turn|attach|use|light|clean|rinse|wash|dry|keep|prepare)\b"
)
_LOOK = re.compile(r"^\W*(?:then |also |now )*(?:observe|record|note|look|watch|examine)\b")


def log(plan: dict[str, Any], code: str, status: str, detail: str) -> None:
    row = {"code": code, "status": status, "detail": detail[:900]}
    if row not in plan["log"]:
        plan["log"].append(row)


def _issue(item: dict[str, Any], code: str, detail: str, **extra: Any) -> None:
    item["issue"] = {"code": code, "detail": detail[:600], **extra}


def settle_instruments(plan: dict[str, Any], printed: list[str]) -> None:
    """Makes each instrument the one the document names. `named` holds (kind, name) as read."""
    instruments: dict[str, str] = {}
    meant: dict[str, set[str]] = {}
    unknown: dict[str, str] = {}
    for kind, name in plan.pop("named"):
        said = kinds_in(name)
        loose = _loosely(name)
        if said:
            right = kind if kind in said else said[0]
        elif loose:
            right = kind if kind in loose else next(iter(loose)) if len(loose) == 1 else ""
        else:
            right = kind if plain(name) == plain(kind.replace("_", " ")) else ""
        if not right:
            unknown[name] = kind
            meant.setdefault(kind, set()).add("")
            continue
        meant.setdefault(kind, set()).add(right)
        instruments.setdefault(right, name)
        if right != kind:
            log(plan, "instrument_corrected", "fixed", f"{name}: {label(kind)} → {label(right)}")
    rows = [r for r in printed if not re.match(r"(?i)\s*(figure|table)\b", r)]
    # The list at the top often leaves out something a later step picks up, such as a magnet.
    rows += [s["quote"] or s["instruction"] for s in _steps(plan)]
    listed = list(dict.fromkeys(k for r in rows for k in kinds_in(r)))
    missing = [k for k in listed if k not in instruments]
    for kind in missing:
        instruments[kind] = label(kind)
    if listed:
        detail = ", ".join(label(k) for k in (missing or listed))
        log(plan, "equipment_list", "fixed" if missing else "ok", detail)
    plan["instruments"] = instruments

    used: set[str] = set()
    for step in _steps(plan):
        text = f"{step['instruction']} {step['quote'] or ''}"
        for part in ("tool", "target"):
            kind = step[part]
            if not kind or kind not in meant or meant[kind] == {kind}:
                continue
            choices = meant[kind] - {""}
            named = [k for k in kinds_in(text) if k in choices]
            if len(named) == 1 or (len(choices) == 1 and "" not in meant[kind]):
                step[part] = named[0] if named else next(iter(choices))
            else:
                names = [n for n, k in unknown.items() if k == kind]
                used.update(names)
                step[part] = None
                _issue(step, "instrument_unknown", ", ".join(names) or step["title"], part=part)
    spare = [name for name in unknown if name not in used]
    if spare:
        log(plan, "not_drawn", "note", ", ".join(spare))


def _steps(plan: dict[str, Any]) -> list[dict[str, Any]]:
    return [s for t in plan["tests"] for s in t["steps"]]


def settle_step(plan: dict[str, Any], step: dict[str, Any]) -> None:
    """The right instrument for the action, from the words of the step."""
    if step.get("issue") and step["issue"].get("part") == "target":
        return
    text = f"{step['instruction']} {step['quote'] or ''}"
    low = plain(step["instruction"])
    before = (step["tool"], step["effect"])
    have = plan["instruments"]
    named = [k for k in kinds_in(text) if k in have]
    electric = any(k in have for k in ("switch", "power_supply", "induction_coil"))

    if electric and not _LOOK.match(low):
        effect = (
            "switch_off"
            if _SWITCH_OFF.search(low)
            else "switch_on"
            if _SWITCH_ON.search(low)
            else None
        )
        if effect:
            step["effect"] = effect
            step["tool"] = next(k for k in USUAL[effect] if k in have)
            step["target"] = None
    if _NEAR.search(low):
        held = [k for k in named if can_do(k, "place_near")]
        if len(held) == 1:
            other = next((k for k in named if k != held[0]), None)
            tube = "cathode_tube" if "cathode_tube" in have else None
            step.update(effect="place_near", tool=held[0], target=other or tube or step["target"])

    if step["effect"] == "measure" and "temperature" in low and "thermometer" in have:
        if step["tool"] != "thermometer":
            step.update(tool="thermometer", target=step["target"] or step["tool"])

    effect = step["effect"]
    if effect not in ANY_INSTRUMENT:
        # A tool named in the sentence wins over one that the sentence does not mention.
        able = [k for k in named if not is_vessel(k) and can_do(k, effect)]
        if len(able) == 1 and not _mentions(text, step["tool"]):
            if is_vessel(step["tool"]) and not step["target"]:
                step["target"] = step["tool"]
            step["tool"] = able[0]
    if not step["tool"] and not named and len(have) == 1:
        named = list(have)
    if not step["tool"] and not named and _LOOK.match(low):
        steps = _steps(plan)
        at = steps.index(step)
        last = steps[at - 1] if at else None
        if last and last["id"].split("-")[0] == step["id"].split("-")[0] and last["tool"]:
            step.update(effect="observe", tool=last["target"] or last["tool"])
            step.pop("issue", None)
    if not step["tool"] and len(named) == 1:
        step["tool"] = named[0]
        step.pop("issue", None)
    vessels = [k for k in named if is_vessel(k) and k != step["tool"]]
    if is_vessel(step["target"]) and len(vessels) == 1 and not _mentions(text, step["target"]):
        step["target"] = vessels[0]

    if step["tool"] and not can_do(step["tool"], effect):
        able = [k for k in USUAL.get(effect, ()) if k in have] or IMPLIED.get(effect, [])
        said = [k for k in named if can_do(k, effect)]
        if len(said) == 1 or len(able) == 1:
            old, step["tool"] = step["tool"], (said if len(said) == 1 else able)[0]
            if is_vessel(old) and not step["target"]:
                step["target"] = old
        elif effect == "mix" and is_vessel(step["target"]) and can_do(step["target"], "mix"):
            step.update(tool=step["target"], target=None)
        elif _LOOK.match(low):
            step["effect"] = "observe"
        elif not able and _ARRANGE.search(low):
            step["effect"] = "prepare"  # moving or connecting something, drawn as setting up
            if len(named) == 1:
                step["tool"] = named[0]
        else:
            detail = f"{label(step['tool'])} – {effect.replace('_', ' ')}"
            _issue(step, "action_impossible", detail, part="tool")
    if not step["tool"] and not step.get("issue"):
        _issue(step, "instrument_unknown", step["title"], part="tool")
    if step["target"] == step["tool"]:
        step["target"] = None
    if step["tool"] and (step["tool"], step["effect"]) != before and not step.get("issue"):
        detail = f"{step['title']}: {label(step['tool'])}, {step['effect'].replace('_', ' ')}"
        log(plan, "action_corrected", "fixed", detail)


def complete_bench(plan: dict[str, Any], printed_text: str) -> None:
    """Everything a step uses is on the bench; what the document never names is reported."""
    extra = []
    said = set(kinds_in(printed_text))
    for step in _steps(plan):
        for kind in (step["tool"], step["target"]):
            if kind and kind not in plan["instruments"]:
                plan["instruments"][kind] = label(kind)
                if kind not in said:
                    extra.append(label(kind))
    if extra:
        log(plan, "added_for_step", "note", ", ".join(dict.fromkeys(extra)))


# ------------------------------------------------------------------ what is seen
_BASE = {"clear": "clear", "blood_red": "red", "blue_green": "blue"}
_COLOUR_WORDS = {
    "colourless": "clear",
    "colorless": "clear",
    "violet": "purple",
    "lilac": "purple",
    "crimson": "red",
    "cream": "yellow",
    "gray": "grey",
    "milky": "white",
    **{c: c for c in "white blue green pink purple yellow orange red brown grey black".split()},
}
_COLOUR_PATTERN = re.compile(rf"\b({'|'.join(_COLOUR_WORDS)})\b")
_NEGATIVE = re.compile(r"\b(?:no|not|never|without|nothing|disappears?|dissolves?|fades?)\b")
_VISUAL_WORDS = [
    (re.compile(pattern), visual)
    for pattern, visual in (
        (r"\bshadow", "shadow"),
        (r"\bwheels?\b.*\b(?:rotat|turn|spin|mov)|\b(?:rotat|spin)\w*.*\bwheel", "wheel_turns"),
        (r"\b(?:bend|bent|deflect|curve)", "beam_bends"),
        (r"\bglow", "glow"),
        (r"\bflame\b", "flame"),
        (r"\bsilver mirror", "silver_mirror"),
        (r"\bprecipitate|\bppt\b", "precipitate"),
        (r"\btwo layers|\bupper layer|\borganic layer", "two_layers"),
        (r"\b(?:coat|coating|coated|deposits?|deposited) ", "metal_coating"),
        (r"\b(?:bubbles|effervescence|fizz)", "bubbles"),
        (r"\b(?:cloudy|milky|turbid)", "cloudy"),
        (r"\b(?:brown|white|violet|purple) (?:gas|fumes|smoke|vapou?r)", "coloured_gas"),
    )
]
_TUBE_ONLY = {"shadow", "wheel_turns", "beam_bends", "glow"}


def _base(colour: str | None) -> str:
    return _BASE.get(colour or "", re.sub(r"^(?:pale|deep|dark)_", "", colour or ""))


def _said_colours(text: str) -> list[str]:
    return [_COLOUR_WORDS[m[1]] for m in _COLOUR_PATTERN.finditer(plain(text))]


def _said_visual(text: str, kinds: set[str]) -> str | None:
    low = plain(text)
    if _NEGATIVE.search(low):
        return None
    return next(
        (v for pattern, v in _VISUAL_WORDS if pattern.search(low) and can_show(kinds, v)), None
    )


def kinds_of(plan: dict[str, Any], test: int) -> set[str]:
    """The instruments an observation can be seen in."""
    used = {k for s in plan["tests"][test]["steps"] for k in (s["tool"], s["target"]) if k}
    return used | ({"cathode_tube"} & set(plan["instruments"]))


def wet(kinds: set[str]) -> bool:
    return "cathode_tube" not in kinds and any(is_vessel(k) for k in kinds)


def shown_visuals(plan: dict[str, Any], test: int) -> list[str]:
    kinds = kinds_of(plan, test)
    liquid = wet(kinds)
    return [v for v in VISUALS if can_show(kinds, v) and (liquid or _NEEDS.get(v) != "liquid")]


def tidy_look(plan: dict[str, Any], test: int, look: dict[str, Any]) -> None:
    """A look that the instruments of this test can show, filled in from its own words."""
    kinds = kinds_of(plan, test)
    allowed = shown_visuals(plan, test)
    said = _said_visual(look["text"], kinds)
    if look["visual"] not in allowed:
        look["visual"] = "none"
    if look["visual"] == "none" and said in allowed and said not in (None, "two_layers"):
        colours = _said_colours(look["text"])
        if said not in SECOND_COLOUR or colours:
            look["visual"] = said
            if said in SECOND_COLOUR:
                was = look["solid"] or look["colour"]
                look["solid"] = was if _base(was) in colours else colours[0]
                if said == "precipitate" and _base(look["colour"]) == _base(look["solid"]):
                    look["colour"] = "clear"
    if look["visual"] not in SECOND_COLOUR:
        look["solid"] = None
    elif not look["solid"]:
        look["solid"] = "white"
    if not wet(kinds):
        look["colour"] = "clear"


def look_problem(plan: dict[str, Any], o: dict[str, Any]) -> str | None:
    """The words that the chosen look contradicts, or None."""
    kinds = kinds_of(plan, o["test"])
    said = _said_visual(o["text"], kinds)
    if said and said != o["visual"] and {said, o["visual"]} != {"glow", "shadow"}:
        return said.replace("_", " ")
    colours = _said_colours(o["text"])
    seen = {_base(o["colour"]), _base(o["solid"])}
    if colours and not seen & set(colours) and (wet(kinds) or o["solid"]):
        return ", ".join(dict.fromkeys(colours))
    return None


# ------------------------------------------------------------------ outside reference
def reference_for(sample: str, test: str) -> tuple[dict[str, Any], dict[str, str]] | None:
    """The fact that covers this sample and test, with the web page it comes from."""
    about = plain(f"{sample} | {test}")
    best: tuple[int, dict[str, Any], dict[str, str]] | None = None
    for practical in _REFERENCE:
        for fact in practical["facts"]:
            match = fact.get("match")
            if not match or (match.get("not") and _phrase(match["not"]).search(about)):
                continue
            hits = [_phrase(words).search(about) for words in match["all"]]
            if all(hits):
                size = sum(len(h[0]) for h in hits if h)
                if best is None or size > best[0]:
                    best = size, fact, practical["sources"][fact["source"]]
    return best and (best[1], best[2])


def agrees(o: dict[str, Any], fact: dict[str, Any]) -> bool:
    return (
        o["colour"] in fact.get("colours", COLOURS)
        and ("solids" not in fact or o["solid"] in fact["solids"])
        and o["visual"] in fact.get("visuals", VISUALS)
    )


def check_observations(plan: dict[str, Any]) -> None:
    """Flags a look that contradicts its own words or an outside reference. An observation that
    is not printed but agrees with a reference is settled by it, and says so."""
    for o in plan["observations"]:
        if o["basis"] == "teacher":
            continue
        o.pop("issue", None)
        o.pop("reference", None)
        tidy_look(plan, o["test"], o)
        if not o["text"]:
            continue
        sample = plan["samples"][o["sample"]]["name"]
        found = reference_for(sample, plan["tests"][o["test"]]["name"])
        problem = look_problem(plan, o)
        if found:
            fact, source = found
            detail = f"{fact['text']} ({source['title']})"
            if agrees(o, fact) and not problem:
                o["reference"] = {"text": fact["text"], **source}
                if o["basis"] is None:
                    o["basis"] = "reference"
                continue
            visual = fact.get("visuals", ["none"])[0]
            if {o["visual"], visual} == {"glow", "shadow"}:
                # Both are seen at once: the glass glows and the cross darkens part of it.
                o.update(visual="shadow", solid=None, basis="reference")
                if fact["text"] not in o["text"]:
                    o["text"] = f"{o['text']} {fact['text']}"
                o["reference"] = {"text": fact["text"], **source}
                continue
            if not agrees(o, fact):
                suggest = {
                    "colour": fact.get("colours", [o["colour"]])[0],
                    "visual": fact.get("visuals", [o["visual"]])[0],
                    "solid": fact.get("solids", [o["solid"]])[0],
                }
                if suggest["visual"] in shown_visuals(plan, o["test"]):
                    _issue(o, "reference_differs", detail, suggest=suggest)
                    continue
        if problem:
            _issue(o, "looks_differ", problem)


# ------------------------------------------------------------------ report
def same_practical(title: str, number: int | None) -> dict[str, Any] | None:
    """The library practical on the same subject: by handbook number, or by a near-equal title."""
    if number is not None:
        found = next((p for p in _REFERENCE if p["experimentNumber"] == number), None)
        return found and {"number": number, "title": found["title"]}

    def words(text: str) -> set[str]:
        small = {"the", "and", "using", "for", "with", "from", "experimental", "experiment"}
        return {w for w in re.findall(r"[a-z0-9]{3,}", plain(text))} - small

    mine = words(title)

    def likeness(practical: dict[str, Any]) -> float:
        names = [words(practical[k]) for k in ("title", "printedTitle")]
        return max(len(mine & n) / len(mine | n) if len(mine & n) > 1 else 0.0 for n in names)

    best = max(_REFERENCE, key=likeness)
    if likeness(best) < 0.6:
        return None
    return {"number": best["experimentNumber"], "title": best["title"]}


def report(plan: dict[str, Any]) -> list[dict[str, str]]:
    """What was checked, for the person who adds the practical."""
    used = list(dict.fromkeys(k for s in _steps(plan) for k in (s["tool"], s["target"]) if k))
    rows: list[dict[str, str]] = []

    def say(code: str, status: str, detail: str) -> None:
        rows.append({"code": code, "status": status, "detail": detail[:900]})

    if not any(s.get("issue") for s in _steps(plan)):
        say("instruments", "ok", ", ".join(label(k) for k in used))
    observations = plan["observations"]
    if all(o["basis"] and not o.get("issue") for o in observations):
        say("observations", "ok", str(len(observations)))
    sources: dict[str, str] = {}
    for o in observations:
        if o.get("reference"):
            sources.setdefault(o["reference"]["text"], o["reference"]["title"])
    for text, title in list(sources.items())[:12]:
        say("reference", "ok", f"{text} ({title})")
    if not any(o.get("reference") or o["basis"] == "teacher" for o in observations):
        say("no_reference", "note", "")
    return [*rows, *plan["log"]][:60]
