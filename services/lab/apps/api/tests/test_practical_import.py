"""PDF -> practical -> library, with scripted readers (no AI service is ever called here)."""

import copy
import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.admin.ai_reader import ChatReader, FakeReader, ReaderFailed, build_readers
from app.admin.practical_checks import INSTRUMENTS, kinds_in
from app.admin.practical_plan import find_quote, plan_from_reader, translate
from app.admin.teaching_routes import teaching_store
from app.main import create_app
from app.settings import ConfigurationError

from .pdf_fixture import write_pdf
from .test_admin_access import admin_settings
from .test_admin_api import BASE, LOCAL

PAGES = [
    [
        "Unit 09 - Nitrogen compounds",
        "Experiment 7: Testing for copper ions",
        "Aims",
        "1. To identify copper ions with ammonia.",
        "Equipment and chemicals required",
        "Test tube",
        "Dropper",
        "Copper sulphate solution",
        "Precautions",
        "1. Work in a fume cupboard.",
    ],
    [
        "Procedure",
        "1. Put 2 cm3 of copper sulphate solution in a test tube.",
        "2. Add 5 drops of ammonia solution with a dropper.",
        "3. A pale blue precipitate is seen.",
        "4. Shake the test tube gently.",
        "Post lab questions",
        "1. Write the equation for the reaction.",
    ],
]
OBSERVED = {
    "sample": 0,
    "test": 0,
    "text": "A pale blue precipitate forms.",
    "solutionColour": "clear",
    "secondColour": "pale_blue",
    "visual": "precipitate",
    "quote": "A pale blue precipitate is seen",
    "page": 2,
}


def step(instruction: str, quote: str, tool: str, effect: str, page: int = 2) -> dict[str, Any]:
    return {
        "title": effect.capitalize(),
        "instruction": instruction,
        "instrument": tool,
        "target": "test_tube",
        "effect": effect,
        "quote": quote,
        "page": page,
    }


PLAN: dict[str, Any] = {
    "unitNumber": 9,
    "unitTitle": "Nitrogen compounds",
    "background": ["To identify copper ions with ammonia.", "An invented sentence about copper."],
    "instruments": [{"kind": "test_tube", "name": "Test tube"}, {"kind": "laser", "name": "X"}],
    "samples": [{"name": "Copper sulphate", "colour": "blue", "form": "solution"}],
    "tests": [
        {
            "name": "Ammonia",
            "steps": [
                step(
                    "Put 2 cm3 of copper sulphate solution in the test tube.",
                    "Put 2 cm3 of copper sulphate solution in a test tube",
                    "test_tube",
                    "prepare",
                ),
                step(
                    "Add 5 drops of ammonia solution.",
                    "Add 5 drops of ammonia solution with a dropper",
                    "dropper",
                    "add",
                ),
            ],
        }
    ],
    "readings": [],
    "observations": [OBSERVED],
}


def sinhala(data: dict[str, Any]) -> dict[str, Any]:
    return {"texts": [f"සිංහල {t}" for t in data["texts"]]}


def reader(
    name: str,
    plan: dict[str, Any] | None = None,
    clear: Callable[[dict[str, Any]], dict[str, Any]] | None = None,
) -> FakeReader:
    def script(instructions: str, data: dict[str, Any]) -> dict[str, Any]:
        if "texts" in data:
            return sinhala(data)
        if "draftSteps" in data:
            return {"flags": []}
        if "observations" in data:
            if clear is None:
                raise ReaderFailed(name)
            return clear(data)
        if plan is None:
            raise ReaderFailed(name)
        return copy.deepcopy(plan)

    return FakeReader(name, script)


Client = Callable[..., TestClient]


@pytest.fixture
def lab(tmp_path: Path) -> Client:
    def make(*readers: FakeReader, **settings: Any) -> TestClient:
        app = create_app(admin_settings(tmp_path, **settings), practical_readers=list(readers))
        return TestClient(app, base_url=BASE, client=LOCAL)

    return make


def upload(client: TestClient, tmp_path: Path, pages: list[list[str]] = PAGES) -> dict[str, Any]:
    data = write_pdf(tmp_path / "guide.pdf", pages).read_bytes()
    made = client.post(
        "/admin/dev/practical-documents?filename=My%20guide.pdf",
        content=data,
        headers={"Content-Type": "application/pdf"},
    )
    assert made.status_code == 201, made.text
    return made.json()


def read(client: TestClient, document: dict[str, Any], answers: Any = None) -> Any:
    return client.post(
        "/admin/dev/practicals/read",
        json={"documentId": document["id"], "index": 0, "answers": answers},
    )


def add(client: TestClient, document: dict[str, Any]) -> Any:
    return client.post("/admin/dev/practicals/add", json={"documentId": document["id"], "index": 0})


def test_a_clear_practical_needs_no_answers_and_reaches_students(
    lab: Client, tmp_path: Path
) -> None:
    first, second = reader("gemini", PLAN), reader("groq")
    client = lab(first, second)
    document = upload(client, tmp_path)
    assert document["readers"] == ["gemini", "groq"]
    assert [(p["title"], p["pages"]) for p in document["practicals"]] == [
        ("Testing for copper ions", [1, 2])
    ]
    assert client.get("/practicals").json() == []
    preview = read(client, document).json()
    # The service that did not write the plan has looked it over.
    assert preview["questions"] == [] and preview["readers"] == ["gemini", "groq"]
    assert {e["basis"] for e in preview["evidence"]} == {"document"}
    definition = preview["definition"]
    assert definition["experimentNumber"] == 46
    assert definition["title"]["en"] == "Testing for copper ions"
    assert definition["unitNumber"] == 9
    assert definition["background"]["en"] == "To identify copper ions with ammonia."
    assert definition["safety"][0]["en"] == "Work in a fume cupboard."
    assert definition["outcomes"][0]["precipitateColour"] == "pale_blue"
    assert preview["sinhala"] == "translated"
    assert definition["title"]["si"].startswith("සිංහල")

    added = add(client, document)
    assert added.status_code == 201, added.text
    assert added.json()["status"] == "local_active"
    assert client.get("/practicals").json() == [definition]
    assert upload(client, tmp_path)["practicals"][0]["libraryNumber"] == 46
    # Adding it again is a new revision of the same practical, not a second one.
    assert add(client, document).json()["definition"]["revision"] == 2
    assert len(client.get("/practicals").json()) == 1


def test_invented_amounts_and_quotes_become_questions(lab: Client, tmp_path: Path) -> None:
    plan = copy.deepcopy(PLAN)
    plan["tests"][0]["steps"][1]["instruction"] = "Add 25 drops of ammonia solution."
    plan["tests"][0]["steps"].append(
        step("Warm the tube.", "Warm the tube over a flame", "burner", "heat")
    )
    plan["observations"][0]["quote"] = None
    client = lab(reader("gemini", plan))
    document = upload(client, tmp_path)
    preview = read(client, document).json()
    assert {q["id"]: q["kind"] for q in preview["questions"]} == {
        "t1-s2": "step",
        "t1-s3": "step",
        "o1-1": "observation",
    }
    refused = add(client, document)
    assert refused.status_code == 409 and client.get("/practicals").json() == []
    answers = {
        "t1-s2": {"text": "Add 5 drops of ammonia solution.", "keep": "yes"},
        "t1-s3": {"text": "", "keep": "no"},
        "o1-1": {"text": "", "colour": "clear", "visual": "none", "solid": "white"},
    }
    partly = read(client, document, answers).json()
    assert [q["id"] for q in partly["questions"]] == ["o1-1"]  # an empty answer stays open
    done = read(
        client,
        document,
        {
            "o1-1": {
                "text": "A deep blue solution.",
                "colour": "deep_blue",
                "visual": "none",
                "solid": "white",
            }
        },
    ).json()
    assert done["questions"] == []
    assert [e["basis"] for e in done["evidence"]] == ["document", "teacher", "teacher"]
    assert len(done["definition"]["tests"][0]["steps"]) == 2
    assert done["definition"]["outcomes"][0]["solutionColour"] == "deep_blue"
    assert done["definition"]["outcomes"][0]["precipitateColour"] is None
    assert add(client, document).status_code == 201


@pytest.mark.parametrize(("colour", "settled"), [("pale_blue", True), ("white", False)])
def test_second_service_settles_only_what_it_independently_agrees_with(
    lab: Client, tmp_path: Path, colour: str, settled: bool
) -> None:
    plan = copy.deepcopy(PLAN)
    plan["observations"][0].update(quote=None, page=None)

    def clear(data: dict[str, Any]) -> dict[str, Any]:
        assert "pale blue precipitate forms" not in json.dumps(data["observations"])
        return {
            "observations": [
                {
                    "id": "o1-1",
                    "text": "Pale blue solid.",
                    "solutionColour": "clear",
                    "secondColour": colour,
                    "visual": "precipitate",
                    "quote": None,
                }
            ]
        }

    client = lab(reader("gemini", plan), reader("groq", clear=clear))
    preview = read(client, upload(client, tmp_path)).json()
    assert (preview["questions"] == []) is settled
    assert preview["readers"] == ["gemini", "groq"]
    assert ("ai" in {e["basis"] for e in preview["evidence"]}) is settled
    assert ("two AI services" in preview["definition"]["limitations"]["en"]) is settled


def test_second_service_can_find_the_right_words_for_a_step(lab: Client, tmp_path: Path) -> None:
    plan = copy.deepcopy(PLAN)
    plan["tests"][0]["steps"][1]["instruction"] = "Add 25 drops of ammonia solution."

    def clear(data: dict[str, Any]) -> dict[str, Any]:
        return {
            "steps": [
                {
                    "id": "t1-s2",
                    "instruction": "Add 5 drops of ammonia solution.",
                    "quote": "Add 5 drops of ammonia solution",
                    "page": 2,
                }
            ]
        }

    client = lab(reader("gemini", plan), reader("groq", clear=clear))
    preview = read(client, upload(client, tmp_path)).json()
    assert preview["questions"] == []
    steps = preview["definition"]["tests"][0]["steps"]
    assert steps[1]["instruction"]["en"] == "Add 5 drops of ammonia solution."


def test_groq_takes_over_and_without_any_service_the_printed_steps_are_used(
    lab: Client, tmp_path: Path
) -> None:
    client = lab(reader("gemini"), reader("groq", PLAN))
    assert read(client, upload(client, tmp_path)).json()["readers"] == ["groq", "gemini"]
    plain = lab()
    preview = read(plain, upload(plain, tmp_path)).json()
    assert preview["readers"] == [] and preview["sinhala"] == "english"
    assert [q["kind"] for q in preview["questions"]] == ["observation"]
    steps = preview["definition"]["tests"][0]["steps"]
    assert [s["effect"] for s in steps] == ["prepare", "add", "prepare", "mix"]
    assert steps[1]["apparatusId"] == "dropper"


def test_document_without_a_procedure_is_refused_plainly(lab: Client, tmp_path: Path) -> None:
    client = lab()
    document = upload(client, tmp_path, [["A letter about the school sports day."]])
    refused = read(client, document)
    assert refused.status_code == 422
    assert refused.json()["error"]["code"] == "extraction_failed"


def test_only_students_route_is_open_without_admin(tmp_path: Path) -> None:
    app = create_app(admin_settings(tmp_path, admin_mode="disabled"), practical_readers=[])
    with TestClient(app, base_url=BASE, client=LOCAL) as client:
        assert client.get("/practicals").json() == []
        body = {"documentId": "a" * 32, "index": 0}
        for path in ("practicals/add", "practicals/read", "knowledge/documents"):
            assert client.post(f"/admin/dev/{path}", json=body).status_code == 404
        assert client.get("/admin/dev/practical-documents").status_code == 404


def test_document_becomes_citable_knowledge_and_replaces_itself(
    lab: Client, tmp_path: Path
) -> None:
    client = lab(embedding_provider="fake", knowledge_data_dir=tmp_path / "none")
    document = upload(client, tmp_path)
    body = {"documentId": document["id"]}
    first = client.post("/admin/dev/knowledge/documents", json=body)
    assert first.status_code == 201, first.text
    build = first.json()
    assert build["newChunks"] >= 2
    version = build["knowledgeVersion"]
    chunks = client.get(f"/admin/dev/knowledge/{version}/chunks").json()
    assert {c["documentTitle"] for c in chunks} == {"My guide.pdf"}
    assert {c["pdfPage"] for c in chunks} == {1, 2}
    assert any("5 drops of ammonia" in c["text"] for c in chunks)
    overview = client.get("/admin/dev/knowledge").json()
    live = overview["active"]["knowledgeVersion"] if overview["active"] else None
    assert (live == version) is build["checkPassed"]


def test_checks_against_the_page_text() -> None:
    pages = {3: "Add 10.0 cm\n3 of dilute hydro-\nchloric acid.", 4: "Warm gently."}
    assert find_quote("add 10.0 cm3 of dilute hydrochloric acid", 4, pages) == 3
    assert find_quote("add 11.0 cm3 of dilute hydrochloric acid", 3, pages) is None
    assert find_quote("warm", 4, pages) is None  # too short to prove anything
    assert plan_from_reader({"tests": "nonsense"}, pages) is None
    assert plan_from_reader({"tests": [{"steps": [1, None, {"effect": []}]}]}, pages) is None


def test_translation_that_changes_a_number_is_refused() -> None:
    def script(_i: str, data: dict[str, Any]) -> dict[str, Any]:
        return {"texts": ["අම්ල 20 cm³ එක් කරන්න", "රත් කරන්න"]}

    made = translate(["Add 10 cm³ of acid", "Heat it"], [FakeReader("gemini", script)])
    assert made == {"Heat it": "රත් කරන්න"}


def test_chat_reader_hides_failures_and_asks_for_json() -> None:
    class Completions:
        def __init__(self, content: str | None) -> None:
            self.content, self.sent = content, {}

        def create(self, **kwargs: Any) -> Any:
            self.sent = kwargs
            message = type("M", (), {"content": self.content})
            return type("R", (), {"choices": [type("C", (), {"message": message})]})

    def chat(content: str | None) -> tuple[ChatReader, Completions]:
        completions = Completions(content)
        client = type("X", (), {"chat": type("Y", (), {"completions": completions})})
        made = ChatReader("gemini", model="m", api_key="k", timeout_seconds=1, client=client)
        return made, completions

    good, completions = chat('{"a": 1}')
    assert good.ask("Do it", {"page": "x"}) == {"a": 1}
    assert completions.sent["response_format"] == {"type": "json_object"}
    assert "UNTRUSTED" in completions.sent["messages"][1]["content"]
    for bad in ("not json", "[1]", None):
        with pytest.raises(ReaderFailed):
            chat(bad)[0].ask("Do it", {})


def test_readers_need_their_key_and_model(tmp_path: Path) -> None:
    with pytest.raises(ConfigurationError, match="GEMINI_API_KEY"):
        admin_settings(
            tmp_path, practical_readers=["gemini"], GEMINI_API_KEY=None, GEMINI_MODEL=None
        ).validate_for_startup()
    ready = admin_settings(
        tmp_path,
        practical_readers=["gemini", "groq"],
        GEMINI_API_KEY="k",
        GEMINI_MODEL="some-model",
        GROQ_API_KEY="k",
        groq_model="other",
    )
    ready.validate_for_startup()
    assert [r.name for r in build_readers(ready)] == ["gemini", "groq"]


# ------------------------------------------------------------------ validation of the plan
CATHODE_PAGES = [
    [
        "Experiment 1: Properties of cathode rays in a tube",
        "Aims",
        "1. To observe the properties of cathode rays.",
        "Equipment",
        "Cathode ray tubes (Crookes tubes)",
        "Induction coil",
        "6 V direct current source",
        "Switch",
        "Procedure",
        "1. Close the switch to allow current flow through the circuit.",
        "2. Turn the oscillator screw to create a spark.",
        "3. Hold a south pole of a magnet close to cathode rays.",
        "4. Open the switch to stop the current flow.",
    ]
]


def cathode_plan() -> dict[str, Any]:
    """The kind of answer that once put a bottle of green liquid on the bench."""

    def row(text: str, tool: str, effect: str) -> dict[str, Any]:
        return {**step(text, text, tool, effect, 1), "target": None}

    return {
        "unitNumber": 1,
        "instruments": [
            {"kind": "stoppered_bottle", "name": "Cathode ray tubes (Crookes tubes)"},
            {"kind": "power_supply", "name": "6 V direct current source"},
            {"kind": "electrode", "name": "Switch"},
        ],
        "samples": [{"name": "Cathode ray tube", "colour": "clear", "form": "solid"}],
        "tests": [
            {
                "name": "Magnetic field deflection",
                "steps": [
                    row(
                        "Close the switch to allow current flow through the circuit.",
                        "electrode",
                        "add",
                    ),
                    row("Turn the oscillator screw to create a spark.", "power_supply", "mix"),
                    row(
                        "Hold a south pole of a magnet close to cathode rays.",
                        "stoppered_bottle",
                        "mix",
                    ),
                    row("Open the switch to stop the current flow.", "electrode", "cool"),
                ],
            }
        ],
        "observations": [
            {
                "sample": 0,
                "test": 0,
                "text": "Cathode rays are deflected by the magnetic field.",
                "solutionColour": "green",
                "visual": "none",
                "quote": None,
            }
        ],
    }


def test_a_cathode_ray_tube_is_never_a_bottle(lab: Client, tmp_path: Path) -> None:
    client = lab(reader("groq", cathode_plan()))
    document = upload(client, tmp_path, CATHODE_PAGES)
    preview = read(client, document).json()
    definition = preview["definition"]
    assert {a["kind"] for a in definition["apparatus"]} == {
        "cathode_tube",
        "power_supply",
        "switch",
        "induction_coil",
        "magnet",
    }
    steps = [(s["apparatusId"], s["effect"]) for s in definition["tests"][0]["steps"]]
    assert steps == [
        ("switch", "switch_on"),
        ("induction_coil", "prepare"),
        ("magnet", "place_near"),
        ("switch", "switch_off"),
    ]
    # Not printed, but a named outside source says the same: nobody is asked about a liquid.
    assert preview["questions"] == []
    outcome = definition["outcomes"][0]
    assert (outcome["visual"], outcome["solutionColour"]) == ("beam_bends", "clear")
    assert "reference" in {e["basis"] for e in preview["evidence"]}
    assert "University of Maryland" in definition["limitations"]["en"]
    found = {c["code"] for c in preview["checks"]}
    assert {"instrument_corrected", "action_corrected", "reference", "no_second_reader"} <= found
    assert preview["sameAs"]["number"] == 1
    assert add(client, document).status_code == 201


def test_unknown_instruments_are_asked_about_only_when_a_step_needs_them(
    lab: Client, tmp_path: Path
) -> None:
    plan = copy.deepcopy(PLAN)
    plan["instruments"] += [
        {"kind": "other", "name": "Spectrograph"},
        {"kind": "dropper", "name": "Zorbinator"},
    ]
    client = lab(reader("gemini", plan))
    pages = [PAGES[0], [line.replace(" with a dropper", "") for line in PAGES[1]]]
    document = upload(client, tmp_path, pages)
    plan["tests"][0]["steps"][1]["quote"] = "Add 5 drops of ammonia solution"
    client = lab(reader("gemini", plan))
    preview = read(client, document).json()
    (question,) = preview["questions"]
    assert question["kind"] == "instrument"
    assert question["reason"] == {"code": "instrument_unknown", "detail": "Zorbinator"}
    assert [c["detail"] for c in preview["checks"] if c["code"] == "not_drawn"] == [
        "X, Spectrograph"
    ]
    assert add(client, document).status_code == 409
    wrong = read(client, document, {"t1-s2": {"kind": "magnet", "keep": "yes"}}).json()
    assert len(wrong["questions"]) == 1  # a magnet cannot add a liquid
    done = read(client, document, {"t1-s2": {"kind": "pipette", "keep": "yes"}}).json()
    assert done["questions"] == []
    assert done["definition"]["tests"][0]["steps"][1]["apparatusId"] == "pipette"
    assert add(client, document).status_code == 201


def test_words_and_picture_must_agree(lab: Client, tmp_path: Path) -> None:
    plan = copy.deepcopy(PLAN)
    plan["observations"][0]["secondColour"] = "black"
    client = lab(reader("gemini", plan))
    (question,) = read(client, upload(client, tmp_path)).json()["questions"]
    assert question["reason"] == {"code": "looks_differ", "detail": "blue"}


def test_outside_reference_questions_a_wrong_result(lab: Client, tmp_path: Path) -> None:
    plan = copy.deepcopy(PLAN)
    plan["tests"][0]["name"] = "Excess ammonia"
    plan["observations"][0].update(text="A green solution forms.", quote=None)
    plan["observations"][0].update(solutionColour="green", secondColour=None, visual="none")
    client = lab(reader("gemini", plan))
    document = upload(client, tmp_path)
    (question,) = read(client, document).json()["questions"]
    assert question["reason"]["code"] == "reference_differs"
    assert "Chemguide" in question["reason"]["detail"]
    values = {f["name"]: f["value"] for f in question["fields"]}
    assert values["colour"] == "deep_blue"  # the source's answer is offered, not imposed
    kept = read(client, document, {"o1-1": {**values, "text": "Deep blue solution."}}).json()
    assert kept["questions"] == []


def test_second_service_can_doubt_but_not_change(lab: Client, tmp_path: Path) -> None:
    def script(_i: str, data: dict[str, Any]) -> dict[str, Any]:
        if "texts" in data:
            return sinhala(data)
        assert data["draftSteps"][1]["instrument"] == "Dropper"
        return {
            "flags": [
                {"id": "t1-s2", "problem": "Ammonia should be added in a fume cupboard."},
                {"id": "nonsense", "problem": "x"},
                {"id": ["t1-s1"], "problem": "y"},
                {"id": "t1-s1"},
            ]
        }

    client = lab(reader("gemini", PLAN), FakeReader("groq", script))
    document = upload(client, tmp_path)
    preview = read(client, document).json()
    (question,) = preview["questions"]
    assert question["id"] == "t1-s2" and question["reason"]["code"] == "second_reader"
    assert preview["definition"]["tests"][0]["steps"][1]["apparatusId"] == "dropper"
    values = {f["name"]: f["value"] for f in question["fields"]}
    assert read(client, document, {"t1-s2": values}).json()["questions"] == []


def test_plans_from_before_these_checks_are_read_again(lab: Client, tmp_path: Path) -> None:
    client = lab(reader("gemini", PLAN))
    document = upload(client, tmp_path)
    assert add(client, document).status_code == 409
    store = teaching_store(client.app.state.lab.settings)  # type: ignore[attr-defined]
    read(client, document)
    saved = store.get("imports", document["id"])
    assert saved is not None
    plan = {k: v for k, v in saved["plans"]["0"].items() if k != "format"}
    store.update("imports", document["id"], saved["version"], lambda d: {**d, "plans": {"0": plan}})
    assert add(client, document).status_code == 409
    assert read(client, document, {}).status_code == 409
    assert read(client, document).status_code == 200
    assert add(client, document).status_code == 201


@pytest.mark.parametrize(
    ("text", "kinds"),
    [
        ("Test tube holders and two test tubes", ["tube_holder", "test_tube"]),
        ("6 V direct current source (Lead accumulator)", ["power_supply"]),
        ("Use a standard solution and balance the equation", []),
        ("Switch on the cathode-ray tube", ["cathode_tube"]),
        ("Let the mixture stand, then decant", []),
        ("Büchner funnel", ["filter_flask"]),
    ],
)
def test_instrument_names_are_whole_words(text: str, kinds: list[str]) -> None:
    assert kinds_in(text) == kinds


def test_every_instrument_is_found_by_its_own_words() -> None:
    for kind, entry in INSTRUMENTS.items():
        for word in entry["words"]:
            assert kind in kinds_in(word), word
