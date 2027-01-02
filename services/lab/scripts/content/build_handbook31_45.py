"""Writes content/experiments/teaching/handbook31-45.v1.json.

Every procedure, chemical and quantity below is taken from the NIE Practical Handbook (2018)
pages named in `pages`. Two kinds of value are NOT from the handbook and are marked as such in
the definitions: `simulated` instrument readings and `simulatedTimesS` stopwatch times. They are
teaching values for calculation practice (see the notes next to each one).
Sinhala text is a draft until a teacher reviews it.

Run from services/lab:  python scripts/content/build_handbook31_45.py
"""

import json
from pathlib import Path

SHA = "1d32553317439d992adccc75ba905f98e35b87536607362736f175722ab9fcbe"
TITLE = "G.C.E. (A/L) Chemistry Practical Handbook (NIE, 2018)"
OUT = Path(__file__).resolve().parents[2] / "content/experiments/teaching/handbook31-45.v1.json"

UNITS = {
    11: ("Unit 11 – Chemical kinetics", "ඒකක 11 – රසායනික චාලක විද්‍යාව"),
    12: ("Unit 12 – Equilibrium", "ඒකක 12 – සමතුලිතතාව"),
    13: ("Unit 13 – Electrochemistry", "ඒකක 13 – විද්‍යුත් රසායනය"),
    14: (
        "Unit 14 – Industrial chemistry and environmental pollution",
        "ඒකක 14 – කාර්මික රසායනය හා පරිසර දූෂණය",
    ),
}
KINDS = {
    "test_tube": ("Test tube", "පරීක්ෂණ නළය"),
    "boiling_tube": ("Boiling tube", "කැකෑරුම් නළය"),
    "beaker": ("Beaker", "බීකරය"),
    "conical_flask": ("Titration flask", "අනුමාපන ප්ලාස්කුව"),
    "glass_rod": ("Glass rod", "වීදුරු කූර"),
    "dropper": ("Dropper", "බිංදු දමනය"),
    "reagent_bottle": ("Reagent bottle", "ප්‍රතිකාරක බෝතලය"),
    "water_bath": ("Hot water bath", "උණු ජල තාපකය"),
    "ice_bath": ("Ice bath", "අයිස් තාපකය"),
    "burner": ("Bunsen burner", "බන්සන් දාහකය"),
    "retort_stand": ("Stand and clamp", "ආධාරකය හා කලම්පය"),
    "delivery_tube": ("Delivery tube", "විසර්ජක නළය"),
    "stopwatch": ("Stop-watch", "විරාම ඔරලෝසුව"),
    "burette": ("Burette", "බියුරෙට්ටුව"),
    "pipette": ("Pipette", "පිපෙට්ටුව"),
    "volumetric_flask": ("Volumetric flask", "පරිමාමිතික ප්ලාස්කුව"),
    "measuring_cylinder": ("Measuring cylinder", "මිනුම් සරාව"),
    "thermometer": ("Thermometer", "උෂ්ණත්වමානය"),
    "funnel": ("Funnel", "පුනීලය"),
    "separating_funnel": ("Separating funnel", "බේරුම් පුනීලය"),
    "balance": ("Balance", "තුලාව"),
    "round_flask": ("Distillation flask", "ආසවන ප්ලාස්කුව"),
    "condenser": ("Condenser", "කන්ඩෙන්සරය"),
    "filter_flask": ("Buchner funnel and filter flask", "බුක්නර් පුනීලය හා පෙරුම් ප්ලාස්කුව"),
    "power_supply": ("Variable DC supply", "විචල්‍ය සරල ධාරා සැපයුම"),
    "electrode": ("Silver wire electrode", "රිදී කම්බි ඉලෙක්ට්‍රෝඩය"),
    "stoppered_bottle": ("Dark stoppered bottle", "තද පැහැ ඇබ සහිත බෝතලය"),
    "mortar": ("Mortar and pestle", "වංගෙඩිය හා මෝල්ගස"),
    "marked_paper": ("White paper marked X", "X ලකුණ සහිත සුදු කඩදාසිය"),
    "colour_chart": ("Universal indicator colour chart", "සාර්වත්‍ර දර්ශක වර්ණ සටහන"),
}
EYE = (
    "Wear eye protection while performing the experiment.",
    "පරීක්ෂණය කරන විට ඇස් ආරක්ෂක පළඳින්න.",
)
VIRTUAL = (
    "Virtual learning only. Do the real practical under your teacher's supervision.",
    "මෙය අතථ්‍ය ඉගෙනීමකි. සැබෑ පරීක්ෂණය ගුරු අධීක්ෂණය යටතේ කරන්න.",
)
SIMULATED = (
    "Instrument readings are simulated teaching values, not NIE measurements.",
    "උපකරණ පාඨාංක අනුකරණය කළ ඉගැන්වීමේ අගයන් මිස NIE මිනුම් නොවේ.",
)


def L(pair):
    return {"en": pair[0], "si": pair[1]}


NAMES = {
    i["kind"]: i["name"]
    for i in json.loads(
        (OUT.parents[2] / "library/instruments.v1.json").read_text(encoding="utf-8")
    )["instruments"]
}
#: Equipment printed in the handbook that no step picks up, and names that differ between
#: practicals: (kind, its label here, or None for the usual name).
ALSO = {
    34: [("stopper", ("Rubber stoppers", "රබර් ඇබ"))],
    35: [("white_tile", ("White paper", "සුදු කඩදාසිය"))],
    37: [("measuring_cylinder", None)],
    38: [("beaker", None), ("reagent_bottle", None)],
    40: [("electrode", ("Silver wire and graphite electrodes", "රිදී කම්බි හා මිනිරන් ඉලෙක්ට්‍රෝඩ"))],
    41: [
        ("conical_flask", ("Conical flask", "කේතුකාකාර ප්ලාස්කුව")),
        ("hot_plate", ("Magnetic stirrer", "චුම්බක මන්ථකය")),
        ("beaker", None),
    ],
    42: [
        ("measuring_cylinder", None),
        ("conical_flask", ("Conical flask", "කේතුකාකාර ප්ලාස්කුව")),
        ("hot_plate", ("Heating mantle", "තාපන ආවරණය")),
        ("glass_rod", None),
    ],
    43: [("conical_flask", ("Conical (Erlenmeyer) flask", "කේතුකාකාර (අර්ලන්මේයර්) ප්ලාස්කුව"))],
    44: [("beaker", None)],
    45: [("beaker", None)],
}


def equipment(number, tools, capacities):
    labels = {k: L(KINDS[k]) for k in tools}
    for kind, label in ALSO.get(number, []):
        labels[kind] = L(label) if label else labels.get(kind, NAMES[kind])
    return [
        {"id": k, "kind": k, "label": label, "capacityCm3": capacities.get(k)}
        for k, label in labels.items()
    ]


def look(solution, second=None, visual="none"):
    return {
        "solutionColour": solution,
        "precipitateColour": second,
        "visual": visual,
        "sourceIndexes": [0],
    }


def step(id, title, text, tool, effect, target=None, appearance=None):
    out = {"id": id, "title": L(title), "instruction": L(text), "apparatusId": tool, "effect": effect}
    if target:
        out["targetId"] = target
    if appearance:
        out["appearance"] = appearance
    return out


def test(id, label, steps, **extra):
    return {"id": id, "label": L(label), "steps": steps, "temperatureRangeC": None, **extra}


def sample(id, label, colour="clear", form=None):
    out = {"id": id, "label": L(label), "colour": colour}
    if form:
        out["form"] = form
    return out


def outcome(sample_id, test_id, text, solution, second=None, visual="none"):
    return {
        "sampleId": sample_id,
        "testId": test_id,
        "observation": L(text),
        **look(solution, second, visual),
    }


def reading(id, label, unit, low, high, decimals, step_id, tool, values):
    simulated = (
        [{"sampleId": k, "value": v} for k, v in values.items()]
        if isinstance(values, dict)
        else [{"sampleId": None, "value": values}]
    )
    return {
        "id": id, "label": L(label), "unit": unit, "min": low, "max": high, "decimals": decimals,
        "stepId": step_id, "apparatusId": tool, "simulated": simulated,
    }  # fmt: skip


def term(reading_id, minus=None, scale=1, offset=0, power=1):
    return {
        "readingId": reading_id, "minusReadingId": minus, "scale": scale, "offset": offset,
        "power": power,
    }  # fmt: skip


def result(id, label, unit, factor, terms, working, samples=None):
    return {
        "id": id, "label": L(label), "unit": unit, "factor": factor, "terms": terms,
        "working": L(working), "sampleIds": samples,
    }  # fmt: skip


def practical(number, title, unit, pages, aims, background, limits, safety, chemicals, pre, post,
              tools, samples, tests, outcomes=(), layout="open_bench", kinetics=(), readings=(),
              results=(), equations=(), capacities=None):  # fmt: skip
    capacities = capacities or {}
    out = {
        "schemaVersion": "1.0.0",
        "id": f"handbook-{number}",
        "revision": 1,
        "experimentNumber": number,
        "title": {"en": f"Experiment {number}: {title[0]}", "si": f"පරීක්ෂණය {number}: {title[1]}"},
        "unitNumber": unit,
        "unitTitle": L(UNITS[unit]),
        "template": "fixed_volume_kinetics" if kinetics else "reaction_comparison",
        "layout": layout,
        "aims": [L(a) for a in aims],
        "background": L(background),
        "limitations": L(limits),
        "safety": [L(s) for s in (VIRTUAL, *safety)],
        "chemicals": [L(c) for c in chemicals],
        "preLab": [L(q) for q in pre],
        "postLab": [L(q) for q in post],
        "sources": [{"title": TITLE, "pdfPages": list(pages), "sha256": SHA, "url": None}],
        "apparatus": equipment(number, tools, capacities),
        "samples": samples,
        "tests": tests,
        "outcomes": list(outcomes),
        "concentrationsMolDm3": list(kinetics),
        "translationStatus": "draft",
    }
    if readings:
        out["readings"] = list(readings)
    if results:
        out["results"] = list(results)
    if equations:
        out["equations"] = list(equations)
    return out


def exp31():
    def series(id, label, varied, concentrations, times, volumes):
        return test(
            id,
            label,
            [
                step("place", ("Place the beaker on the X", "බීකරය X ලකුණ මත තබන්න"),
                     ("Put the beaker on the white paper marked with a black X.",
                      "කළු X ලකුණ ඇති සුදු කඩදාසිය මත බීකරය තබන්න."),
                     "beaker", "prepare", "marked_paper"),
                step("thiosulfate", ("Add thiosulfate and water", "තයෝසල්ෆේට් හා ජලය එක් කරන්න"),
                     volumes, "measuring_cylinder", "pour", "beaker"),
                step("acid", ("Add the nitric acid and start timing", "නයිට්‍රික් අම්ලය එක් කර කාලය මනින්න"),
                     ("Add the HNO₃ and start the stop-watch at the same moment.",
                      "HNO₃ එක් කරන මොහොතේම විරාම ඔරලෝසුව අරඹන්න."),
                     "reagent_bottle", "pour", "beaker", look("pale_yellow", visual="cloudy")),
                step("time", ("Time the disappearance of the X", "X නොපෙනී යන කාලය මනින්න"),
                     ("Look down from a fixed height. Stop the watch when sulfur hides the X. "
                      "Enter the time for each of the five mixtures.",
                      "ස්ථිර උසකින් පහළ බලන්න. සල්ෆර් නිසා X නොපෙනී යන විට නවත්වන්න. "
                      "මිශ්‍රණ පහේම කාල ඇතුළත් කරන්න."),
                     "stopwatch", "measure", "beaker", look("yellow", visual="cloudy")),
                step("compare", ("Compare the rates", "සීඝ්‍රතා සසඳන්න"),
                     ("Use 1/t as the relative rate and read the order from the graph.",
                      "සාපේක්ෂ සීඝ්‍රතාව ලෙස 1/t ගෙන ප්‍රස්තාරයෙන් පෙළ ලබා ගන්න."),
                     "stopwatch", "observe", "beaker"),
            ],
            concentrationsMolDm3=concentrations,
            variedQuantity=L(varied),
            simulatedTimesS=times,
        )

    return practical(
        31,
        ("Effect of concentration on the rate of Na₂S₂O₃ with HNO₃",
         "Na₂S₂O₃ හා HNO₃ ප්‍රතික්‍රියාවේ සීඝ්‍රතාවට සාන්ද්‍රණයේ බලපෑම"),
        11, [103, 104, 105],
        [("To investigate the effect of reactant concentration on the rate of a reaction.",
          "ප්‍රතික්‍රියක සාන්ද්‍රණය සීඝ්‍රතාවට බලපාන අයුරු සෙවීම."),
         ("To determine the order of the reaction and write its rate equation.",
          "ප්‍රතික්‍රියාවේ පෙළ සොයා සීඝ්‍රතා සමීකරණය ලිවීම.")],
        ("The time taken to form a constant amount of solid sulfur is measured, so 1/t can be used "
         "as the relative rate.",
         "නියත සල්ෆර් ප්‍රමාණයක් සෑදීමට ගතවන කාලය මැනෙන නිසා සාපේක්ෂ සීඝ්‍රතාව ලෙස 1/t ගත හැක."),
        ("Concentrations are worked out from the volumes in Tables 31.1 and 31.2 (total 30 cm³). "
         "The stop-watch times are simulated teaching values, not NIE measurements.",
         "සාන්ද්‍රණ 31.1 හා 31.2 වගුවල පරිමා අනුව (මුළු 30 cm³) ගණනය කර ඇත. "
         "කාල අගයන් අනුකරණය කළ ඉගැන්වීමේ අගයන් මිස NIE මිනුම් නොවේ."),
        [("Sulfur dioxide is released: work in good ventilation.",
          "සල්ෆර් ඩයොක්සයිඩ් පිට වේ: හොඳ වාතාශ්‍රය සහිතව වැඩ කරන්න.")],
        [("3.0 mol dm⁻³ HNO₃", "3.0 mol dm⁻³ HNO₃"),
         ("0.15 mol dm⁻³ sodium thiosulfate solution (40 g dm⁻³ as printed)",
          "0.15 mol dm⁻³ සෝඩියම් තයෝසල්ෆේට් ද්‍රාවණය (මුද්‍රිත අගය 40 g dm⁻³)"),
         ("Distilled water", "ආසවනය කළ ජලය")],
        [("Write the balanced chemical equation for the reaction between Na₂S₂O₃ and HNO₃.",
          "Na₂S₂O₃ හා HNO₃ අතර තුලිත රසායනික සමීකරණය ලියන්න."),
         ("What are the observations of the above reaction?",
          "ඉහත ප්‍රතික්‍රියාවේ නිරීක්ෂණ මොනවාද?")],
        [("Why is the HNO₃ concentration kept higher than the Na₂S₂O₃ concentration?",
          "Na₂S₂O₃ සාන්ද්‍රණයට වඩා HNO₃ සාන්ද්‍රණය ඉහළ මට්ටමක තබන්නේ ඇයි?"),
         ("Draw the graphs of 1/t against [Na₂S₂O₃] and [Na₂S₂O₃] against t.",
          "1/t එදිරිව [Na₂S₂O₃] හා [Na₂S₂O₃] එදිරිව t ප්‍රස්තාර අඳින්න.")],
        ["beaker", "marked_paper", "stopwatch", "measuring_cylinder", "reagent_bottle"],
        [sample("mixture", ("Thiosulfate and acid mixtures", "තයෝසල්ෆේට් හා අම්ල මිශ්‍රණ"))],
        [
            series("vary_thiosulfate", ("Vary Na₂S₂O₃ (Table 31.1)", "Na₂S₂O₃ වෙනස් කිරීම (31.1 වගුව)"),
                   ("[Na₂S₂O₃] in the mixture", "මිශ්‍රණයේ [Na₂S₂O₃]"),
                   [0.125, 0.1, 0.075, 0.05, 0.025], [20, 25.4, 33.1, 50.8, 98.5],
                   ("Measure 25, 20, 15, 10 and 5 cm³ of 0.15 mol dm⁻³ Na₂S₂O₃ and make each up to "
                    "25 cm³ with water. The acid is 5.0 cm³ every time.",
                    "0.15 mol dm⁻³ Na₂S₂O₃ 25, 20, 15, 10, 5 cm³ මැන ජලයෙන් 25 cm³ දක්වා සාදන්න. "
                    "අම්ලය සෑම විටම 5.0 cm³ වේ.")),
            series("vary_acid", ("Vary HNO₃ (Table 31.2)", "HNO₃ වෙනස් කිරීම (31.2 වගුව)"),
                   ("[HNO₃] in the mixture", "මිශ්‍රණයේ [HNO₃]"),
                   [0.5, 0.4, 0.3, 0.2, 0.1], [20, 20.4, 20.9, 21.5, 22.6],
                   ("Keep Na₂S₂O₃ at 25.0 cm³. Use 5, 4, 3, 2 and 1 cm³ of HNO₃ and add water to "
                    "keep the total at 30 cm³.",
                    "Na₂S₂O₃ 25.0 cm³ නියතව තබන්න. HNO₃ 5, 4, 3, 2, 1 cm³ ගෙන මුළු පරිමාව 30 cm³ "
                    "වන සේ ජලය එක් කරන්න.")),
        ],
        kinetics=[0.125, 0.1, 0.075, 0.05, 0.025],
        equations=["Na₂S₂O₃(aq) + 2HNO₃(aq) → S(s) + 2NaNO₃(aq) + SO₂(g) + H₂O(l)"],
    )  # fmt: skip


def exp32():
    def series(id, label, varied, concentrations, times, volumes):
        return test(
            id,
            label,
            [
                step("iron", ("Prepare beaker I", "I බීකරය සකසන්න"), volumes,
                     "measuring_cylinder", "pour", "beaker", look("pale_yellow")),
                step("iodide", ("Prepare beaker II", "II බීකරය සකසන්න"),
                     ("In the second beaker mix KI, 15.0 cm³ of 0.006 mol dm⁻³ thiosulfate and about "
                      "5 drops of starch.",
                      "දෙවන බීකරයේ KI, 0.006 mol dm⁻³ තයෝසල්ෆේට් 15.0 cm³ හා පිෂ්ට බිංදු 5ක් පමණ "
                      "මිශ්‍ර කරන්න."),
                     "conical_flask", "prepare"),
                step("start", ("Mix and start the stop-watch", "මිශ්‍ර කර ඔරලෝසුව අරඹන්න"),
                     ("Pour beaker I into beaker II, start timing at once and swirl.",
                      "I බීකරය II බීකරයට වත් කර එවිටම කාලය මැනීම අරඹා කලතන්න."),
                     "conical_flask", "pour", "beaker", look("pale_yellow")),
                step("time", ("Time the blue colour", "නිල් පැහැය ලැබෙන කාලය මනින්න"),
                     ("Stop at the first appearance of blue. Enter the time for all five mixtures.",
                      "නිල් පැහැය මුලින්ම දිස්වන විට නවත්වන්න. මිශ්‍රණ පහේම කාල ඇතුළත් කරන්න."),
                     "stopwatch", "measure", "beaker", look("deep_blue")),
                step("compare", ("Find the order", "පෙළ සොයන්න"),
                     ("Plot 1/t against concentration and decide the order.",
                      "සාන්ද්‍රණයට එදිරිව 1/t ප්‍රස්තාර කර පෙළ තීරණය කරන්න."),
                     "stopwatch", "observe", "beaker"),
            ],
            concentrationsMolDm3=concentrations,
            variedQuantity=L(varied),
            simulatedTimesS=times,
        )

    return practical(
        32,
        ("Order of reaction with respect to Fe³⁺ for Fe³⁺ with I⁻",
         "Fe³⁺ හා I⁻ ප්‍රතික්‍රියාවේ Fe³⁺ අනුබද්ධ පෙළ නිර්ණය"),
        11, [106, 107, 108, 109],
        [("To determine the order and the rate expression of a reaction experimentally.",
          "ප්‍රතික්‍රියාවක පෙළ හා සීඝ්‍රතා ප්‍රකාශනය පරීක්ෂණාත්මකව නිර්ණය කිරීම.")],
        ("A small fixed amount of thiosulfate removes iodine as it forms. When the thiosulfate is "
         "used up, iodine and starch give a blue colour: a built-in clock.",
         "කුඩා නියත තයෝසල්ෆේට් ප්‍රමාණයක් සෑදෙන අයඩීන් ඉවත් කරයි. එය අවසන් වූ විට අයඩීන් හා "
         "පිෂ්ටය නිල් පැහැයක් දෙයි: මෙය අභ්‍යන්තර ඔරලෝසුවකි."),
        ("Concentrations are worked out from the volumes in the handbook tables (total 50 cm³). The "
         "stop-watch times are simulated teaching values, not NIE measurements.",
         "සාන්ද්‍රණ අත්පොතේ වගුවල පරිමා අනුව (මුළු 50 cm³) ගණනය කර ඇත. කාල අගයන් අනුකරණය කළ "
         "ඉගැන්වීමේ අගයන් මිස NIE මිනුම් නොවේ."),
        [("The iron(III) solution contains sulfuric acid: avoid skin contact.",
          "යකඩ(III) ද්‍රාවණයේ සල්ෆියුරික් අම්ලය ඇත: සම මත ගැටීමෙන් වළකින්න.")],
        [("Acidified 0.10 mol dm⁻³ ammonium iron(III) sulfate", "ආම්ලික 0.10 mol dm⁻³ ඇමෝනියම් යකඩ(III) සල්ෆේට්"),
         ("3.0 mol dm⁻³ potassium iodide", "3.0 mol dm⁻³ පොටෑසියම් අයඩයිඩ්"),
         ("0.006 mol dm⁻³ sodium thiosulfate", "0.006 mol dm⁻³ සෝඩියම් තයෝසල්ෆේට්"),
         ("Starch solution, dilute H₂SO₄, distilled water", "පිෂ්ට ද්‍රාවණය, තනුක H₂SO₄, ආසවනය කළ ජලය")],
        [("For R = k[A]²[B], what is the overall order, and what happens to the rate when both "
          "concentrations are doubled?",
          "R = k[A]²[B] සඳහා සම්පූර්ණ පෙළ කුමක්ද? සාන්ද්‍රණ දෙකම දෙගුණ කළ විට සීඝ්‍රතාවට කුමක් වේද?"),
         ("How is k affected when [A] is doubled at constant temperature?",
          "නියත උෂ්ණත්වයේදී [A] දෙගුණ කළ විට k වෙනස් වන්නේ කෙසේද?")],
        [("When a concentration is doubled, what happens to the rate if the order is 0, 1 or 2?",
          "සාන්ද්‍රණය දෙගුණ කළ විට පෙළ 0, 1, 2 නම් සීඝ්‍රතාවට කුමක් වේද?"),
         ("Can Fe³⁺ and S₂O₃²⁻ be added together? Give reasons.",
          "Fe³⁺ හා S₂O₃²⁻ එකට එක් කළ හැකිද? හේතු දක්වන්න."),
         ("Why is the KI concentration kept higher than the others in experiment A?",
          "A පරීක්ෂණයේ KI සාන්ද්‍රණය අනෙක් ඒවාට වඩා ඉහළින් තබන්නේ ඇයි?"),
         ("Why is water added to the mixture?", "මිශ්‍රණයට ජලය එක් කරන්නේ ඇයි?")],
        ["beaker", "conical_flask", "measuring_cylinder", "stopwatch"],
        [sample("mixture", ("Iron(III) and iodide mixtures", "යකඩ(III) හා අයඩයිඩ් මිශ්‍රණ"))],
        [
            series("vary_iron", ("A. Vary Fe³⁺", "A. Fe³⁺ වෙනස් කිරීම"),
                   ("[Fe³⁺] in the mixture", "මිශ්‍රණයේ [Fe³⁺]"),
                   [0.05, 0.04, 0.03, 0.02, 0.01], [12, 15.2, 19.8, 30.5, 59],
                   ("Measure 25, 20, 15, 10 and 5 cm³ of the Fe³⁺ solution and make each up to 25 cm³ "
                    "with dilute H₂SO₄. KI is 10.0 cm³ every time.",
                    "Fe³⁺ ද්‍රාවණයෙන් 25, 20, 15, 10, 5 cm³ මැන තනුක H₂SO₄ වලින් 25 cm³ දක්වා සාදන්න. "
                    "KI සෑම විටම 10.0 cm³ වේ.")),
            series("vary_iodide", ("B. Vary I⁻", "B. I⁻ වෙනස් කිරීම"),
                   ("[I⁻] in the mixture", "මිශ්‍රණයේ [I⁻]"),
                   [0.6, 0.48, 0.36, 0.24, 0.12], [12, 18.6, 33.6, 74, 302],
                   ("Keep the Fe³⁺ solution at 25.0 cm³. Use 10, 8, 6, 4 and 2 cm³ of KI with water to "
                    "keep the total constant.",
                    "Fe³⁺ ද්‍රාවණය 25.0 cm³ නියතව තබන්න. මුළු පරිමාව නියත වන සේ KI 10, 8, 6, 4, 2 cm³ "
                    "ජලය සමඟ ගන්න.")),
        ],
        kinetics=[0.05, 0.04, 0.03, 0.02, 0.01],
        equations=["2I⁻(aq) + 2Fe³⁺(aq) → I₂(aq) + 2Fe²⁺(aq)   (slow)",
                   "I₂(aq) + 2S₂O₃²⁻(aq) → 2I⁻(aq) + S₄O₆²⁻(aq)   (fast)"],
    )  # fmt: skip


def exp33():
    def stress(id, label, add_title, add_text, colour):
        steps = [
            step("mix", ("Mix iron(III) and thiocyanate", "යකඩ(III) හා තයෝසයනේට් මිශ්‍ර කරන්න"),
                 ("Add about 2 cm³ of iron(III) solution and 2 cm³ of thiocyanate solution to a test "
                  "tube and mix well.",
                  "පරීක්ෂණ නළයකට යකඩ(III) ද්‍රාවණ 2 cm³ හා තයෝසයනේට් ද්‍රාවණ 2 cm³ පමණ එක් කර "
                  "හොඳින් මිශ්‍ර කරන්න."),
                 "dropper", "add", "test_tube", look("blood_red")),
            step("dilute", ("Dilute to pale orange", "ලා තැඹිලි වන තෙක් තනුක කරන්න"),
                 ("Dilute until the solution is pale orange, then divide it into four test tubes.",
                  "ද්‍රාවණය ලා තැඹිලි පැහැ වන තෙක් තනුක කර පරීක්ෂණ නළ හතරකට බෙදන්න."),
                 "beaker", "pour", "test_tube", look("orange")),
        ]
        if add_title:
            steps.append(step("stress", add_title, add_text, "dropper", "add", "test_tube", look(colour)))
        steps.append(
            step("observe", ("Compare with the control", "පාලකය සමඟ සසඳන්න"),
                 ("Hold the tube beside the control and record the colour.",
                  "නළය පාලක නළය අසල තබා වර්ණය සටහන් කරන්න."),
                 "test_tube", "observe"))
        return test(id, label, steps)

    return practical(
        33,
        ("Dynamic equilibrium using the Fe³⁺ and SCN⁻ system",
         "Fe³⁺ හා SCN⁻ පද්ධතියෙන් ගතික සමතුලිතතාව අධ්‍යයනය"),
        12, [110, 111, 112],
        [("To develop a better understanding of a dynamic chemical equilibrium.",
          "ගතික රසායනික සමතුලිතතාව වඩා හොඳින් අවබෝධ කර ගැනීම."),
         ("To investigate the effect of a stress on the equilibrium position.",
          "සමතුලිතතා පිහිටීමට ආතතියක බලපෑම සෙවීම.")],
        ("The mixture of pale yellow Fe³⁺ and blood-red [FeSCN]²⁺ looks orange. A shift to the right "
         "makes it redder; a shift to the left makes it paler.",
         "ලා කහ Fe³⁺ හා ලේ රතු [FeSCN]²⁺ මිශ්‍රණය තැඹිලි පැහැයක් ගනී. දකුණට නැඹුරු වූ විට රතු වැඩි වන "
         "අතර වමට නැඹුරු වූ විට සුදුමැලි වේ."),
        ("Shows the direction of each colour change only. Concentrations and Kc are not calculated.",
         "වර්ණ වෙනස්වීමේ දිශාව පමණක් පෙන්වයි. සාන්ද්‍රණ හා Kc ගණනය නොකරයි."),
        [("Sodium hydroxide and the acidic iron(III) solution irritate skin and eyes.",
          "සෝඩියම් හයිඩ්‍රොක්සයිඩ් හා ආම්ලික යකඩ(III) ද්‍රාවණය සම හා ඇස් වලට හානිකරයි.")],
        [("0.05 mol dm⁻³ Fe(NO₃)₃ or FeCl₃ in 0.5 mol dm⁻³ HNO₃", "0.5 mol dm⁻³ HNO₃ හි 0.05 mol dm⁻³ Fe(NO₃)₃ හෝ FeCl₃"),
         ("0.005 mol dm⁻³ potassium thiocyanate", "0.005 mol dm⁻³ පොටෑසියම් තයෝසයනේට්"),
         ("1.0 mol dm⁻³ sodium hydroxide", "1.0 mol dm⁻³ සෝඩියම් හයිඩ්‍රොක්සයිඩ්"),
         ("Solid Fe(NO₃)₃ or FeCl₃ and KSCN", "ඝන Fe(NO₃)₃ හෝ FeCl₃ හා KSCN")],
        [("Write the balanced equilibrium reaction for the above system.",
          "ඉහත පද්ධතිය සඳහා තුලිත සමතුලිත ප්‍රතික්‍රියාව ලියන්න."),
         ("Write the balanced equation for the aqueous complex reacting with SCN⁻ ions.",
          "ජලීය සංකීර්ණය SCN⁻ අයන සමඟ ප්‍රතික්‍රියා කිරීමේ තුලිත සමීකරණය ලියන්න.")],
        [("Use Le Châtelier's principle to explain the observations.",
          "ලෙ ෂැටලියර් මූලධර්මයෙන් නිරීක්ෂණ පහදන්න."),
         ("Why is an acidic medium necessary for this system?",
          "මෙම පද්ධතියට ආම්ලික මාධ්‍යයක් අවශ්‍ය වන්නේ ඇයි?"),
         ("10.0 cm³ of 2.0×10⁻³ mol dm⁻³ Fe(NO₃)₃ and 10.0 cm³ of 2.0×10⁻³ mol dm⁻³ KSCN give "
          "[FeSCN²⁺] = 1.5×10⁻⁴ mol dm⁻³ at equilibrium. Calculate the equilibrium constant.",
          "2.0×10⁻³ mol dm⁻³ Fe(NO₃)₃ 10.0 cm³ හා 2.0×10⁻³ mol dm⁻³ KSCN 10.0 cm³ මිශ්‍ර කළ විට "
          "සමතුලිතතාවේදී [FeSCN²⁺] = 1.5×10⁻⁴ mol dm⁻³ වේ. සමතුලිතතා නියතය ගණනය කරන්න.")],
        ["test_tube", "dropper", "beaker", "reagent_bottle"],
        [sample("equilibrium", ("Iron(III) thiocyanate mixture", "යකඩ(III) තයෝසයනේට් මිශ්‍රණය"), "pale_yellow")],
        [
            stress("control", ("Tube 1: control", "නළය 1: පාලකය"), None, None, None),
            stress("hydroxide", ("Tube 2: add NaOH", "නළය 2: NaOH එක් කිරීම"),
                   ("Add sodium hydroxide", "සෝඩියම් හයිඩ්‍රොක්සයිඩ් එක් කරන්න"),
                   ("Add 10 drops of sodium hydroxide to the second tube.",
                    "දෙවන නළයට සෝඩියම් හයිඩ්‍රොක්සයිඩ් බිංදු 10ක් එක් කරන්න."), "pale_yellow"),
            stress("iron", ("Tube 3: add Fe³⁺", "නළය 3: Fe³⁺ එක් කිරීම"),
                   ("Add more iron(III)", "තවත් යකඩ(III) එක් කරන්න"),
                   ("Add a little solid Fe(NO₃)₃, or 10 drops of iron(III) nitrate, to the third tube.",
                    "තෙවන නළයට ඝන Fe(NO₃)₃ ස්වල්පයක් හෝ යකඩ(III) නයිට්‍රේට් බිංදු 10ක් එක් කරන්න."),
                   "blood_red"),
            stress("thiocyanate", ("Tube 4: add SCN⁻", "නළය 4: SCN⁻ එක් කිරීම"),
                   ("Add more thiocyanate", "තවත් තයෝසයනේට් එක් කරන්න"),
                   ("Add a little solid KSCN, or 10 drops of potassium thiocyanate, to the fourth tube.",
                    "හතරවන නළයට ඝන KSCN ස්වල්පයක් හෝ පොටෑසියම් තයෝසයනේට් බිංදු 10ක් එක් කරන්න."),
                   "blood_red"),
        ],
        [
            outcome("equilibrium", "control",
                    ("The control stays orange: nothing has disturbed the equilibrium.",
                     "පාලක නළය තැඹිලි පැහැයෙන්ම පවතී: සමතුලිතතාව බාධා වී නැත."), "orange"),
            outcome("equilibrium", "hydroxide",
                    ("The colour fades towards pale yellow. OH⁻ removes Fe³⁺, so the equilibrium shifts left.",
                     "වර්ණය ලා කහ දෙසට අඩු වේ. OH⁻ මගින් Fe³⁺ ඉවත් වන බැවින් සමතුලිතතාව වමට නැඹුරු වේ."),
                    "pale_yellow"),
            outcome("equilibrium", "iron",
                    ("The solution turns deeper red. Extra Fe³⁺ shifts the equilibrium right.",
                     "ද්‍රාවණය තද රතු වේ. අමතර Fe³⁺ නිසා සමතුලිතතාව දකුණට නැඹුරු වේ."), "blood_red"),
            outcome("equilibrium", "thiocyanate",
                    ("The solution turns deeper red. Extra SCN⁻ shifts the equilibrium right.",
                     "ද්‍රාවණය තද රතු වේ. අමතර SCN⁻ නිසා සමතුලිතතාව දකුණට නැඹුරු වේ."), "blood_red"),
        ],
        equations=["Fe³⁺(aq) + SCN⁻(aq) ⇌ [FeSCN]²⁺(aq)"],
    )  # fmt: skip


def exp34():
    def bath(id, label, tool, title, text, effect, gas):
        return test(id, label, [
            step("react", ("Add acid to the copper", "තඹ වලට අම්ලය එක් කරන්න"),
                 ("Put about 5 g of copper turnings in a boiling tube and add about 5 cm³ of "
                  "concentrated HNO₃.",
                  "කැකෑරුම් නළයකට තඹ කැබලි 5 g පමණ දමා සාන්ද්‍ර HNO₃ 5 cm³ පමණ එක් කරන්න."),
                 "reagent_bottle", "pour", "boiling_tube", look("blue_green", visual="bubbles")),
            step("collect", ("Collect the brown gas", "දුඹුරු වායුව එකතු කරන්න"),
                 ("Connect the delivery tube at once. Fill three identical test tubes to the same "
                  "colour.",
                  "විසර්ජක නළය වහාම සම්බන්ධ කරන්න. සමාන නළ තුනක් එකම වර්ණයට පුරවන්න."),
                 "delivery_tube", "prepare", "test_tube", look("clear", "brown", "coloured_gas")),
            step("bath", title, text, tool, effect, "test_tube", look("clear", gas, "coloured_gas")),
            step("observe", ("Compare the colours", "වර්ණ සසඳන්න"),
                 ("Compare the tube with the one at room temperature.",
                  "කාමර උෂ්ණත්වයේ ඇති නළය සමඟ සසඳන්න."), "test_tube", "observe"),
        ])  # fmt: skip

    return practical(
        34,
        ("Effect of temperature on the NO₂(g) and N₂O₄(g) system",
         "NO₂(g) හා N₂O₄(g) පද්ධතියට උෂ්ණත්වයේ බලපෑම"),
        12, [113, 114],
        [("To develop a better understanding of dynamic equilibrium in a gaseous system.",
          "වායුමය පද්ධතියක ගතික සමතුලිතතාව වඩා හොඳින් අවබෝධ කර ගැනීම."),
         ("To investigate the effect of a stress on the position of the equilibrium.",
          "සමතුලිතතා පිහිටීමට ආතතියක බලපෑම සෙවීම.")],
        ("2NO₂ (brown) ⇌ N₂O₄ (colourless), ΔH = −58 kJ mol⁻¹. Heating favours the endothermic "
         "direction, back to brown NO₂.",
         "2NO₂ (දුඹුරු) ⇌ N₂O₄ (අවර්ණ), ΔH = −58 kJ mol⁻¹. රත් කිරීම තාපාවශෝෂක දිශාව, එනම් දුඹුරු NO₂ "
         "සෑදීම, දිරි ගන්වයි."),
        ("Shows relative colour only. Gas concentrations are not calculated. The handbook's extra "
         "cobalt(II) experiment is not part of this simulation.",
         "සාපේක්ෂ වර්ණය පමණක් පෙන්වයි. වායු සාන්ද්‍රණ ගණනය නොකරයි. අත්පොතේ අමතර කොබෝල්ට්(II) "
         "පරීක්ෂණය මෙහි ඇතුළත් නැත."),
        [("NO₂ is toxic and concentrated HNO₃ is corrosive: use a fume cupboard.",
          "NO₂ විෂ සහිත අතර සාන්ද්‍ර HNO₃ විඛාදක වේ: ධූම කුටියක් භාවිත කරන්න.")],
        [("Concentrated HNO₃", "සාන්ද්‍ර HNO₃"), ("Copper turnings", "තඹ කැබලි"),
         ("Ice and hot water", "අයිස් හා උණු ජලය")],
        [("What are the methods of preparing NO₂ gas in the laboratory? Write balanced equations.",
          "විද්‍යාගාරයේ NO₂ වායුව සෑදීමේ ක්‍රම මොනවාද? තුලිත සමීකරණ ලියන්න."),
         ("What is the colour of a sample of NO₂ gas?", "NO₂ වායු සාම්පලයක වර්ණය කුමක්ද?")],
        [("Sketch how the concentrations of NO₂ and N₂O₄ change when more NO₂ is added, when N₂O₄ is "
          "removed, and when the temperature is increased or decreased.",
          "NO₂ එක් කළ විට, N₂O₄ ඉවත් කළ විට හා උෂ්ණත්වය වැඩි හෝ අඩු කළ විට NO₂ හා N₂O₄ සාන්ද්‍රණ "
          "වෙනස් වන අයුරු ප්‍රස්තාරගත කරන්න."),
         ("Explain the observations you expect when the pressure is increased.",
          "පීඩනය වැඩි කළ විට අපේක්ෂිත නිරීක්ෂණ පහදන්න.")],
        ["boiling_tube", "retort_stand", "delivery_tube", "test_tube", "reagent_bottle", "beaker",
         "ice_bath", "water_bath"],
        [sample("gas", ("Copper turnings", "තඹ කැබලි"), "clear", "solid")],
        [
            bath("cold", ("Cold water", "සීතල ජලය"), "ice_bath",
                 ("Cool the tube", "නළය සිසිල් කරන්න"),
                 ("Close the tube with a cork and stand it in cold water.",
                  "නළය ඇබයකින් වසා සීතල ජලයේ තබන්න."), "cool", "pale_brown"),
            bath("room", ("Room temperature", "කාමර උෂ්ණත්වය"), "beaker",
                 ("Keep at room temperature", "කාමර උෂ්ණත්වයේ තබන්න"),
                 ("Close the tube with a cork and stand it in water at room temperature.",
                  "නළය ඇබයකින් වසා කාමර උෂ්ණත්වයේ ජලයේ තබන්න."), "prepare", "brown"),
            bath("warm", ("Warm water", "උණු ජලය"), "water_bath",
                 ("Warm the tube", "නළය උණුසුම් කරන්න"),
                 ("Close the tube with a cork and stand it in warm water.",
                  "නළය ඇබයකින් වසා උණු ජලයේ තබන්න."), "heat", "dark_brown"),
        ],
        [
            outcome("gas", "cold",
                    ("The brown colour becomes paler than at room temperature: more N₂O₄ forms.",
                     "කාමර උෂ්ණත්වයට වඩා දුඹුරු පැහැය අඩු වේ: වැඩිපුර N₂O₄ සෑදේ."),
                    "clear", "pale_brown", "coloured_gas"),
            outcome("gas", "room",
                    ("The brown colour stays the same: this is the reference tube.",
                     "දුඹුරු පැහැය වෙනස් නොවේ: මෙය යොමු නළයයි."), "clear", "brown", "coloured_gas"),
            outcome("gas", "warm",
                    ("The brown colour becomes darker than at room temperature: more NO₂ forms.",
                     "කාමර උෂ්ණත්වයට වඩා දුඹුරු පැහැය තද වේ: වැඩිපුර NO₂ සෑදේ."),
                    "clear", "dark_brown", "coloured_gas"),
        ],
        equations=["2NO₂(g) ⇌ N₂O₄(g)   ΔH = −58 kJ mol⁻¹"],
    )  # fmt: skip


def exp35():
    salts = [
        ("sodium_chloride", "NaCl", "green", "neutral"),
        ("sodium_acetate", "CH₃COONa", "blue", "basic"),
        ("ammonium_acetate", "CH₃COONH₄", "green", "neutral"),
        ("ammonium_chloride", "NH₄Cl", "orange", "acidic"),
        ("zinc_chloride", "ZnCl₂", "orange", "acidic"),
        ("aluminium_chloride", "AlCl₃", "red", "acidic"),
        ("magnesium_sulfate", "MgSO₄", "green", "neutral"),
        ("water", None, "green", "neutral"),
    ]
    text = {
        "neutral": ("close to neutral", "උදාසීනයට ආසන්න"),
        "acidic": ("acidic", "ආම්ලික"),
        "basic": ("basic", "භාෂ්මික"),
    }
    colours = {"green": ("green", "කොළ"), "blue": ("blue", "නිල්"), "orange": ("orange", "තැඹිලි"),
               "red": ("red", "රතු")}  # fmt: skip
    label = lambda f: (f, f) if f else ("Distilled water", "ආසවනය කළ ජලය")  # noqa: E731
    return practical(
        35,
        ("Acidic, basic or neutral nature of aqueous salt solutions",
         "ජලීය ලවණ ද්‍රාවණවල ආම්ලික, භාෂ්මික, උදාසීන ස්වභාවය"),
        12, [117, 118],
        [("To classify given salts as acidic, basic or neutral from the pH of their solutions.",
          "දී ඇති ලවණ ඒවායේ ද්‍රාවණවල pH අනුව ආම්ලික, භාෂ්මික හෝ උදාසීන ලෙස වර්ගීකරණය කිරීම.")],
        ("Salts form from acids and bases. The ions of some salts react with water, which changes "
         "the pH of the solution.",
         "ලවණ සෑදෙන්නේ අම්ල හා භෂ්ම වලිනි. සමහර ලවණවල අයන ජලය සමඟ ප්‍රතික්‍රියා කර ද්‍රාවණයේ pH "
         "වෙනස් කරයි."),
        ("Gives the class of each solution, worked out from the parent acid and base. The handbook "
         "leaves the pH table blank, so no pH number is claimed.",
         "මාතෘ අම්ලය හා භෂ්මය අනුව එක් එක් ද්‍රාවණයේ වර්ගය දෙයි. අත්පොතේ pH වගුව හිස් බැවින් pH අගයක් "
         "ඉදිරිපත් නොකරයි."),
        [("Aluminium chloride and zinc chloride irritate skin and eyes.",
          "ඇලුමිනියම් ක්ලෝරයිඩ් හා සින්ක් ක්ලෝරයිඩ් සම හා ඇස් වලට හානිකරයි.")],
        [("Sodium chloride, sodium acetate, ammonium acetate, ammonium chloride, zinc chloride, "
          "aluminium chloride, magnesium sulfate",
          "සෝඩියම් ක්ලෝරයිඩ්, සෝඩියම් ඇසිටේට්, ඇමෝනියම් ඇසිටේට්, ඇමෝනියම් ක්ලෝරයිඩ්, සින්ක් ක්ලෝරයිඩ්, "
          "ඇලුමිනියම් ක්ලෝරයිඩ්, මැග්නීසියම් සල්ෆේට්"),
         ("Universal indicator or pH papers", "සාර්වත්‍ර දර්ශකය හෝ pH කඩදාසි"),
         ("Distilled water", "ආසවනය කළ ජලය")],
        [("Name three salts that are used in day-to-day life.", "එදිනෙදා ජීවිතයේ භාවිත වන ලවණ තුනක් නම් කරන්න."),
         ("Give balanced equations for forming NaCl, (NH₄)₂SO₄ and CH₃COONa by neutralization.",
          "උදාසීනීකරණයෙන් NaCl, (NH₄)₂SO₄ හා CH₃COONa සෑදීමේ තුලිත සමීකරණ දෙන්න.")],
        [("Give examples of acidic, basic and neutral salts available in the laboratory.",
          "විද්‍යාගාරයේ ඇති ආම්ලික, භාෂ්මික හා උදාසීන ලවණ සඳහා උදාහරණ දෙන්න."),
         ("How does the nature of the salt depend on the acid and base that formed it?",
          "ලවණයේ ස්වභාවය එය සෑදූ අම්ලය හා භෂ්මය මත රඳා පවතින්නේ කෙසේද?"),
         ("Classify: C₆H₅COONa, CH₃COOK, Na₃PO₄, BaSO₄, KBr, Na₂CO₃, NaNO₃, (NH₄)₂SO₄.",
          "වර්ගීකරණය කරන්න: C₆H₅COONa, CH₃COOK, Na₃PO₄, BaSO₄, KBr, Na₂CO₃, NaNO₃, (NH₄)₂SO₄.")],
        ["test_tube", "balance", "measuring_cylinder", "dropper", "colour_chart"],
        [sample(i, label(f), "clear", None if i == "water" else "solid") for i, f, _, _ in salts],
        [test("indicator", ("Universal indicator", "සාර්වත්‍ර දර්ශකය"), [
            step("weigh", ("Weigh the salt", "ලවණය කිරා ගන්න"),
                 ("Weigh about 0.5 g of the salt into a clean test tube. Leave the water tube empty.",
                  "ලවණයෙන් 0.5 g පමණ කිරා පිරිසිදු නළයකට දමන්න. ජල නළය හිස්ව තබන්න."),
                 "balance", "weigh", "test_tube"),
            step("dissolve", ("Dissolve in water", "ජලයේ දිය කරන්න"),
                 ("Add 10 cm³ of distilled water and shake until the salt dissolves.",
                  "ආසවනය කළ ජලය 10 cm³ එක් කර ලවණය දියවන තෙක් සොලවන්න."),
                 "measuring_cylinder", "pour", "test_tube", look("clear")),
            step("indicator", ("Add universal indicator", "සාර්වත්‍ර දර්ශකය එක් කරන්න"),
                 ("Add 2 drops of universal indicator.", "සාර්වත්‍ර දර්ශක බිංදු 2ක් එක් කරන්න."),
                 "dropper", "add", "test_tube"),
            step("compare", ("Compare with the colour chart", "වර්ණ සටහන සමඟ සසඳන්න"),
                 ("Hold white paper behind the tube and match the colour to the chart.",
                  "නළය පිටුපස සුදු කඩදාසියක් තබා වර්ණය සටහන සමඟ සසඳන්න."),
                 "colour_chart", "observe", "test_tube"),
        ])],
        [outcome(i, "indicator",
                 (f"{label(f)[0]}: the indicator turns {colours[c][0]}. The solution is {text[k][0]}.",
                  f"{label(f)[1]}: දර්ශකය {colours[c][1]} පැහැ වේ. ද්‍රාවණය {text[k][1]} වේ."), c)
         for i, f, c, k in salts],
    )  # fmt: skip


def titration_start(fill_title, fill_text):
    return [
        step("fill_burette", fill_title, fill_text, "funnel", "pour", "burette"),
    ]


def exp36():
    # 0.21 g in 250 cm3; 50.00 cm3 portions against 0.100 mol dm-3 HCl. The simulated titres follow
    # from the handbook quantities: n = 0.21/106 × 50/250 mol, one mole of H+ per stage.
    first = round(0.21 / 106 * 50 / 250 / 0.100 * 1000, 2)
    return practical(
        36,
        ("Titration between Na₂CO₃ and HCl with phenolphthalein and methyl orange",
         "ෆිනෝප්තලීන් හා මෙතිල් ඔරේන්ජ් සමඟ Na₂CO₃ හා HCl අනුමාපනය"),
        12, [119, 120, 121],
        [("To learn the shape of the titration curve of Na₂CO₃, a diprotic base, with HCl.",
          "ද්විප්‍රෝටික භෂ්මයක් වන Na₂CO₃ හා HCl අනුමාපන වක්‍රයේ හැඩය ඉගෙනීම."),
         ("To detect the two equivalence points with suitable indicators.",
          "සුදුසු දර්ශක මගින් සමකතා ලක්ෂ්‍ය දෙක හඳුනා ගැනීම.")],
        ("CO₃²⁻ takes up H⁺ in two steps. Phenolphthalein shows the first equivalence point and methyl "
         "orange shows the second.",
         "CO₃²⁻ පියවර දෙකකින් H⁺ ලබා ගනී. පළමු සමකතා ලක්ෂ්‍යය ෆිනෝප්තලීන් ද දෙවැන්න මෙතිල් ඔරේන්ජ් ද "
         "පෙන්වයි."),
        ("The simulated titres are worked out from 0.21 g of Na₂CO₃ in 250 cm³, inside the handbook's "
         "0.20–0.22 g range. Warming off CO₂ near the second end point is described, not modelled.",
         "අනුකරණය කළ අනුමාපන අගයන් අත්පොතේ 0.20–0.22 g පරාසය තුළ ඇති Na₂CO₃ 0.21 g, 250 cm³ අනුව "
         "ගණනය කර ඇත. දෙවන අන්ත ලක්ෂ්‍යය අසල CO₂ ඉවත් කිරීම විස්තර කර ඇති නමුත් ආකෘතිගත කර නැත."),
        [EYE], [("0.20–0.22 g of Na₂CO₃", "Na₂CO₃ 0.20–0.22 g"), ("0.100 mol dm⁻³ HCl", "0.100 mol dm⁻³ HCl"),
                ("Phenolphthalein and methyl orange", "ෆිනෝප්තලීන් හා මෙතිල් ඔරේන්ජ්"),
                ("Distilled water", "ආසවනය කළ ජලය")],
        [("Write the two steps in which CO₃²⁻ reacts with H⁺.", "CO₃²⁻ හා H⁺ ප්‍රතික්‍රියා කරන පියවර දෙක ලියන්න."),
         ("Why are two different indicators needed in this titration?",
          "මෙම අනුමාපනයට දර්ශක දෙකක් අවශ්‍ය වන්නේ ඇයි?")],
        [("Two 50 cm³ samples of 0.2 mol dm⁻³ Na₂CO₃ are titrated with 0.2 mol dm⁻³ HCl, one with methyl "
          "orange and one with phenolphthalein. Calculate both burette readings.",
          "0.2 mol dm⁻³ Na₂CO₃ 50 cm³ සාම්පල දෙකක් 0.2 mol dm⁻³ HCl සමඟ, එකක් මෙතිල් ඔරේන්ජ් ද අනෙක "
          "ෆිනෝප්තලීන් ද සහිතව අනුමාපනය කරයි. පාඨාංක දෙක ගණනය කරන්න."),
         ("25 cm³ of a mixture of NaOH and Na₂CO₃ needs 25 cm³ of 0.2 mol dm⁻³ HCl with phenolphthalein "
          "and 30 cm³ with methyl orange. Calculate the ratio of [OH⁻] to [Na₂CO₃].",
          "NaOH හා Na₂CO₃ මිශ්‍රණයකින් 25 cm³ සඳහා 0.2 mol dm⁻³ HCl, ෆිනෝප්තලීන් සමඟ 25 cm³ ද මෙතිල් "
          "ඔරේන්ජ් සමඟ 30 cm³ ද වැය වේ. [OH⁻] හා [Na₂CO₃] අතර අනුපාතය ගණනය කරන්න.")],
        ["burette", "retort_stand", "conical_flask", "pipette", "volumetric_flask", "balance", "funnel", "dropper"],
        [sample("carbonate", ("Na₂CO₃ solution", "Na₂CO₃ ද්‍රාවණය"), "clear")],
        [test("double_indicator", ("Two-indicator titration", "ද්වි දර්ශක අනුමාපනය"), [
            step("weigh", ("Weigh the sodium carbonate", "සෝඩියම් කාබනේට් කිරා ගන්න"),
                 ("Weigh accurately 0.20–0.22 g of Na₂CO₃. This sample is 0.21 g.",
                  "Na₂CO₃ 0.20–0.22 g නිවැරදිව කිරා ගන්න. මෙම සාම්පලය 0.21 g වේ."), "balance", "weigh"),
            step("make_up", ("Make up to 250 cm³", "250 cm³ දක්වා සාදන්න"),
                 ("Transfer to the volumetric flask, rinse in all the solid with 50.00 cm³ of water, "
                  "dissolve, then make up to the mark.",
                  "පරිමාමිතික ප්ලාස්කුවට දමා, ජලය 50.00 cm³ කින් ඝන සියල්ල සෝදා, දිය කර සලකුණ දක්වා "
                  "පුරවන්න."), "volumetric_flask", "mix"),
            step("pipette", ("Pipette 50.00 cm³ into the flask", "50.00 cm³ ප්ලාස්කුවට පිපෙට් කරන්න"),
                 ("Transfer 50.00 cm³ of the solution to the titration flask.",
                  "ද්‍රාවණයෙන් 50.00 cm³ අනුමාපන ප්ලාස්කුවට දමන්න."), "pipette", "pour", "conical_flask",
                 look("clear")),
            step("phenolphthalein", ("Add phenolphthalein", "ෆිනෝප්තලීන් එක් කරන්න"),
                 ("Add 4–5 drops of phenolphthalein. The solution turns pink.",
                  "ෆිනෝප්තලීන් බිංදු 4–5ක් එක් කරන්න. ද්‍රාවණය රෝස වේ."), "dropper", "add", "conical_flask",
                 look("pink")),
            step("fill_burette", ("Rinse and fill the burette", "බියුරෙට්ටුව සෝදා පුරවන්න"),
                 ("Rinse the burette with a little 0.100 mol dm⁻³ HCl, fill it and remove air bubbles "
                  "from the tip.",
                  "0.100 mol dm⁻³ HCl ස්වල්පයකින් බියුරෙට්ටුව සෝදා පුරවා තුඩේ වායු බුබුළු ඉවත් කරන්න."),
                 "funnel", "pour", "burette"),
            step("first_end", ("Titrate to colourless", "අවර්ණ වන තෙක් අනුමාපනය කරන්න"),
                 ("Add HCl slowly. Stop when the pink just disappears and read the burette.",
                  "HCl සෙමින් එක් කරන්න. රෝස පැහැය නැති වූ සැණින් නවත්වා පාඨාංකය ගන්න."),
                 "burette", "titrate", "conical_flask", look("clear")),
            step("methyl_orange", ("Add methyl orange", "මෙතිල් ඔරේන්ජ් එක් කරන්න"),
                 ("Add a few drops of methyl orange to the same flask.",
                  "එම ප්ලාස්කුවටම මෙතිල් ඔරේන්ජ් බිංදු කිහිපයක් එක් කරන්න."), "dropper", "add",
                 "conical_flask", look("orange")),
            step("second_end", ("Titrate to red", "රතු වන තෙක් අනුමාපනය කරන්න"),
                 ("Continue adding HCl. Stop when orange changes to red and read the burette again.",
                  "තවදුරටත් HCl එක් කරන්න. තැඹිලි පැහැය රතු වූ විට නවත්වා නැවත පාඨාංකය ගන්න."),
                 "burette", "titrate", "conical_flask", look("red")),
            step("observe", ("Compare the two volumes", "පරිමා දෙක සසඳන්න"),
                 ("Compare the two readings, then repeat for at least three trials.",
                  "පාඨාංක දෙක සසඳා අවම වශයෙන් තුන් වරක් පරීක්ෂණය කරන්න."), "burette", "observe"),
        ])],
        [outcome("carbonate", "double_indicator",
                 ("Pink turns colourless at the first end point; after methyl orange, orange turns red at "
                  "the second. The second volume is twice the first.",
                  "පළමු අන්ත ලක්ෂ්‍යයේදී රෝස අවර්ණ වේ; මෙතිල් ඔරේන්ජ් පසු දෙවැන්නේදී තැඹිලි රතු වේ. "
                  "දෙවන පරිමාව පළමුවැන්න මෙන් දෙගුණයකි."), "red")],
        layout="titration",
        readings=[
            reading("first_volume", ("HCl used at the first end point", "පළමු අන්ත ලක්ෂ්‍යයේදී HCl පරිමාව"),
                    "cm³", 0, 50, 2, "first_end", "burette", first),
            reading("second_volume", ("Total HCl used at the second end point", "දෙවන අන්ත ලක්ෂ්‍යයේදී මුළු HCl පරිමාව"),
                    "cm³", 0, 50, 2, "second_end", "burette", round(2 * first, 2)),
        ],
        results=[
            result("from_first", ("[Na₂CO₃] from the first end point", "පළමු අන්ත ලක්ෂ්‍යයෙන් [Na₂CO₃]"),
                   "mol dm⁻³", 0.002, [term("first_volume")],
                   ("c = 0.100 × V₁ ÷ 50.00 (1 mol H⁺ per mol CO₃²⁻)",
                    "c = 0.100 × V₁ ÷ 50.00 (CO₃²⁻ මවුලයකට H⁺ මවුල 1)")),
            result("from_second", ("[Na₂CO₃] from the second end point", "දෙවන අන්ත ලක්ෂ්‍යයෙන් [Na₂CO₃]"),
                   "mol dm⁻³", 0.001, [term("second_volume")],
                   ("c = 0.100 × V₂ ÷ (2 × 50.00) (2 mol H⁺ per mol CO₃²⁻)",
                    "c = 0.100 × V₂ ÷ (2 × 50.00) (CO₃²⁻ මවුලයකට H⁺ මවුල 2)")),
        ],
        equations=["H⁺(aq) + CO₃²⁻(aq) → HCO₃⁻(aq)", "H⁺(aq) + HCO₃⁻(aq) → H₂CO₃(aq)"],
        capacities={"volumetric_flask": 250, "burette": 50, "pipette": 50},
    )  # fmt: skip


def hydroxide_titre(ca_extra=0.0, oh_extra=0.0, ksp=6.25e-5):
    """Titre (cm3 of 0.100 HCl for 25.00 cm3) that gives `ksp`, by bisection."""
    low, high = max(oh_extra, 0.0), 1.0
    for _ in range(80):
        oh = (low + high) / 2
        if (ca_extra + (oh - oh_extra) / 2) * oh * oh > ksp:
            high = oh
        else:
            low = oh
    return round(oh * 25 / 0.100, 1)


def exp37():
    # 12.5 cm3 (water) and 14.3 cm3 (0.025 mol dm-3 NaOH) are the handbook's own post-lab titres.
    # The other room-temperature titres follow from the Ksp of the first. The 50 °C and 90 °C
    # titres are chosen only to show that Ca(OH)2 is less soluble in hot water.
    titres = {
        "water_25": 12.5, "water_50": 10.0, "water_90": 6.3,
        "cacl2_050": hydroxide_titre(ca_extra=0.05), "cacl2_025": hydroxide_titre(ca_extra=0.025),
        "naoh_050": hydroxide_titre(oh_extra=0.05), "naoh_025": 14.3,
        "hno3_100": hydroxide_titre(ca_extra=0.05),
    }  # fmt: skip
    names = {
        "water_25": ("1. Water at 25 °C", "1. 25 °C ජලය"),
        "water_50": ("2. Water at about 50 °C", "2. 50 °C පමණ ජලය"),
        "water_90": ("3. Water at about 90 °C", "3. 90 °C පමණ ජලය"),
        "cacl2_050": ("4. 0.050 mol dm⁻³ CaCl₂", "4. 0.050 mol dm⁻³ CaCl₂"),
        "cacl2_025": ("5. 0.025 mol dm⁻³ CaCl₂", "5. 0.025 mol dm⁻³ CaCl₂"),
        "naoh_050": ("6. 0.050 mol dm⁻³ NaOH", "6. 0.050 mol dm⁻³ NaOH"),
        "naoh_025": ("7. 0.025 mol dm⁻³ NaOH", "7. 0.025 mol dm⁻³ NaOH"),
        "hno3_100": ("10. 0.10 mol dm⁻³ HNO₃", "10. 0.10 mol dm⁻³ HNO₃"),
    }

    def ksp(id, samples, ca, working):
        return result(id, ("Ksp of Ca(OH)₂", "Ca(OH)₂ හි Ksp"), "mol³ dm⁻⁹", 1,
                      [term("titre", scale=0.002, offset=ca), term("titre", scale=0.004, power=2)],
                      working, samples)  # fmt: skip

    effects = {
        "water_25": ("This is the reference value.", "මෙය යොමු අගයයි."),
        "water_50": ("Less acid is needed than at 25 °C, so less Ca(OH)₂ has dissolved.",
                     "25 °C ට වඩා අඩු අම්ලයක් වැය වන බැවින් අඩු Ca(OH)₂ ප්‍රමාණයක් දිය වී ඇත."),
        "water_90": ("The smallest titre in water: Ca(OH)₂ is least soluble when hot.",
                     "ජලයේ අඩුම අනුමාපනය: උණුසුම් විට Ca(OH)₂ අඩුවෙන්ම දිය වේ."),
        "cacl2_050": ("Extra Ca²⁺ lowers [OH⁻]: the common-ion effect.", "අමතර Ca²⁺ නිසා [OH⁻] අඩු වේ: පොදු අයන ආචරණය."),
        "cacl2_025": ("Extra Ca²⁺ lowers [OH⁻]: the common-ion effect.", "අමතර Ca²⁺ නිසා [OH⁻] අඩු වේ: පොදු අයන ආචරණය."),
        "naoh_050": ("[OH⁻] is high but part of it is the added NaOH, so less Ca(OH)₂ dissolved.",
                     "[OH⁻] ඉහළ නමුත් එයින් කොටසක් එක් කළ NaOH ය; එබැවින් අඩු Ca(OH)₂ දිය වී ඇත."),
        "naoh_025": ("[OH⁻] is high but part of it is the added NaOH, so less Ca(OH)₂ dissolved.",
                     "[OH⁻] ඉහළ නමුත් එයින් කොටසක් එක් කළ NaOH ය; එබැවින් අඩු Ca(OH)₂ දිය වී ඇත."),
        "hno3_100": ("The acid used up OH⁻, so more solid dissolved and [Ca²⁺] is higher.",
                     "අම්ලය OH⁻ වැය කළ බැවින් වැඩි ඝනයක් දිය වී [Ca²⁺] ඉහළ ගොස් ඇත."),
    }  # fmt: skip
    return practical(
        37,
        ("Solubility product of Ca(OH)₂", "Ca(OH)₂ හි ද්‍රාව්‍යතා ගුණිතය නිර්ණය"),
        12, [122, 123, 124],
        [("To determine the solubility product of Ca(OH)₂ experimentally.",
          "Ca(OH)₂ හි ද්‍රාව්‍යතා ගුණිතය පරීක්ෂණාත්මකව නිර්ණය කිරීම."),
         ("To investigate the effects of common ions, temperature and pH on its solubility.",
          "එහි ද්‍රාව්‍යතාවට පොදු අයන, උෂ්ණත්වය හා pH බලපාන අයුරු සෙවීම.")],
        ("In a saturated solution Ksp = [Ca²⁺][OH⁻]². Titrating with HCl gives [OH⁻], and [Ca²⁺] "
         "follows from it.",
         "සංතෘප්ත ද්‍රාවණයක Ksp = [Ca²⁺][OH⁻]². HCl සමඟ අනුමාපනයෙන් [OH⁻] ද එයින් [Ca²⁺] ද ලැබේ."),
        ("The titres 12.5 and 14.3 cm³ come from the handbook's post-lab questions; the others are "
         "simulated. Stock solutions 8 and 9 (about 1 mol dm⁻³ HNO₃) are left out: 1 g of Ca(OH)₂ "
         "cannot neutralize that much acid, so no saturated solution forms.",
         "12.5 හා 14.3 cm³ අගයන් අත්පොතේ පසු ප්‍රශ්න වලිනි; අනෙක් ඒවා අනුකරණය කළ අගයන්ය. 8 හා 9 "
         "ද්‍රාවණ (1 mol dm⁻³ පමණ HNO₃) ඇතුළත් නොකළේ Ca(OH)₂ 1 g එතරම් අම්ලයක් උදාසීන නොකරන "
         "බැවින් සංතෘප්ත ද්‍රාවණයක් නොසෑදෙන නිසාය."),
        [("Ca(OH)₂, NaOH and the acids irritate skin and eyes.", "Ca(OH)₂, NaOH හා අම්ල සම හා ඇස් වලට හානිකරයි.")],
        [("Solid Ca(OH)₂", "ඝන Ca(OH)₂"), ("0.100 mol dm⁻³ HCl", "0.100 mol dm⁻³ HCl"),
         ("CaCl₂, NaOH and HNO₃ solutions", "CaCl₂, NaOH හා HNO₃ ද්‍රාවණ"),
         ("Phenolphthalein and distilled water", "ෆිනෝප්තලීන් හා ආසවනය කළ ජලය")],
        [("What does a 'saturated solution of calcium hydroxide' mean? Give the equilibrium equation.",
          "'කැල්සියම් හයිඩ්‍රොක්සයිඩ් සංතෘප්ත ද්‍රාවණය' යනු කුමක්ද? සමතුලිත සමීකරණය දෙන්න."),
         ("Predict how adding CaCl₂ changes the amount of Ca(OH)₂ that dissolves.",
          "CaCl₂ එක් කිරීම දියවන Ca(OH)₂ ප්‍රමාණය වෙනස් කරන අයුරු පුරෝකථනය කරන්න.")],
        [("Explain how [Ca²⁺] in the saturated solution changes as [OH⁻] increases.",
          "[OH⁻] වැඩි වන විට සංතෘප්ත ද්‍රාවණයේ [Ca²⁺] වෙනස් වන අයුරු පහදන්න."),
         ("Discuss how Ksp is used in cation group analysis.", "කැටායන කාණ්ඩ විශ්ලේෂණයේ Ksp භාවිතය සාකච්ඡා කරන්න."),
         ("25 cm³ of saturated Ca(OH)₂ needs 12.5 cm³ of 0.1 mol dm⁻³ HCl. Calculate Ksp.",
          "සංතෘප්ත Ca(OH)₂ 25 cm³ සඳහා 0.1 mol dm⁻³ HCl 12.5 cm³ වැය වේ. Ksp ගණනය කරන්න.")],
        ["burette", "retort_stand", "conical_flask", "pipette", "beaker", "glass_rod", "thermometer", "funnel", "dropper"],
        [sample(k, v, "clear") for k, v in names.items()],
        [test("titrate", ("Titrate with HCl", "HCl සමඟ අනුමාපනය"), [
            step("saturate", ("Make the saturated solution", "සංතෘප්ත ද්‍රාවණය සාදන්න"),
                 ("Stir about 1 g of Ca(OH)₂ into 100 cm³ of the chosen liquid. Some solid must remain.",
                  "තෝරාගත් ද්‍රවයෙන් 100 cm³ ට Ca(OH)₂ 1 g පමණ දමා කලතන්න. ඝන ස්වල්පයක් ඉතිරි විය යුතුය."),
                 "glass_rod", "mix", "beaker", look("clear", "white", "precipitate")),
            step("pipette", ("Pipette 25.00 cm³", "25.00 cm³ පිපෙට් කරන්න"),
                 ("Transfer 25.00 cm³ of the clear solution to the titration flask.",
                  "පැහැදිලි ද්‍රාවණයෙන් 25.00 cm³ අනුමාපන ප්ලාස්කුවට දමන්න."), "pipette", "pour",
                 "conical_flask", look("clear")),
            step("indicator", ("Add phenolphthalein", "ෆිනෝප්තලීන් එක් කරන්න"),
                 ("Add a few drops of phenolphthalein.", "ෆිනෝප්තලීන් බිංදු කිහිපයක් එක් කරන්න."),
                 "dropper", "add", "conical_flask", look("pink")),
            step("fill_burette", ("Fill the burette", "බියුරෙට්ටුව පුරවන්න"),
                 ("Fill the burette with 0.100 mol dm⁻³ HCl.", "0.100 mol dm⁻³ HCl වලින් බියුරෙට්ටුව පුරවන්න."),
                 "funnel", "pour", "burette"),
            step("titrate", ("Titrate to colourless", "අවර්ණ වන තෙක් අනුමාපනය කරන්න"),
                 ("Add HCl until the pink just disappears, then read the volume used.",
                  "රෝස පැහැය නැති වන තෙක් HCl එක් කර වැය වූ පරිමාව කියවන්න."), "burette", "titrate",
                 "conical_flask", look("clear")),
            step("observe", ("Work out Ksp", "Ksp ගණනය කරන්න"),
                 ("Compare the Ksp with solution 1. Repeat for two more portions.",
                  "1 ද්‍රාවණයේ Ksp සමඟ සසඳන්න. තවත් කොටස් දෙකකට නැවත කරන්න."), "burette", "observe"),
        ])],
        [outcome(k, "titrate", ("Pink turns colourless at the end point. " + effects[k][0],
                                "අන්ත ලක්ෂ්‍යයේදී රෝස පැහැය අවර්ණ වේ. " + effects[k][1]), "clear") for k in names],
        layout="titration",
        readings=[reading("titre", ("Volume of 0.100 mol dm⁻³ HCl", "0.100 mol dm⁻³ HCl පරිමාව"), "cm³",
                          0, 50, 1, "titrate", "burette", titres)],
        results=[
            result("hydroxide", ("[OH⁻] in the solution", "ද්‍රාවණයේ [OH⁻]"), "mol dm⁻³", 0.004,
                   [term("titre")], ("[OH⁻] = 0.100 × V ÷ 25.00", "[OH⁻] = 0.100 × V ÷ 25.00")),
            ksp("ksp_water", ["water_25", "water_50", "water_90"], 0,
                ("[Ca²⁺] = ½[OH⁻], then Ksp = [Ca²⁺][OH⁻]²", "[Ca²⁺] = ½[OH⁻], එවිට Ksp = [Ca²⁺][OH⁻]²")),
            ksp("ksp_ca_050", ["cacl2_050"], 0.05,
                ("[Ca²⁺] = 0.050 + ½[OH⁻], then Ksp = [Ca²⁺][OH⁻]²", "[Ca²⁺] = 0.050 + ½[OH⁻], එවිට Ksp = [Ca²⁺][OH⁻]²")),
            ksp("ksp_ca_025", ["cacl2_025"], 0.025,
                ("[Ca²⁺] = 0.025 + ½[OH⁻], then Ksp = [Ca²⁺][OH⁻]²", "[Ca²⁺] = 0.025 + ½[OH⁻], එවිට Ksp = [Ca²⁺][OH⁻]²")),
            ksp("ksp_oh_050", ["naoh_050"], -0.025,
                ("[Ca²⁺] = ½([OH⁻] − 0.050), then Ksp = [Ca²⁺][OH⁻]²", "[Ca²⁺] = ½([OH⁻] − 0.050), එවිට Ksp = [Ca²⁺][OH⁻]²")),
            ksp("ksp_oh_025", ["naoh_025"], -0.0125,
                ("[Ca²⁺] = ½([OH⁻] − 0.025), then Ksp = [Ca²⁺][OH⁻]²", "[Ca²⁺] = ½([OH⁻] − 0.025), එවිට Ksp = [Ca²⁺][OH⁻]²")),
            ksp("ksp_acid", ["hno3_100"], 0.05,
                ("[Ca²⁺] = ½(0.10 + [OH⁻]), then Ksp = [Ca²⁺][OH⁻]²", "[Ca²⁺] = ½(0.10 + [OH⁻]), එවිට Ksp = [Ca²⁺][OH⁻]²")),
        ],
        equations=["Ca(OH)₂(s) ⇌ Ca²⁺(aq) + 2OH⁻(aq)"],
        capacities={"burette": 50, "pipette": 25},
    )  # fmt: skip


def exp38():
    # Mass balance with a teaching value KD = 1.2: 2 × Va mmol = KD·c·20 + c·(Va + Vw).
    mixtures = {1: (10, 25), 2: (15, 20), 3: (20, 15), 4: (25, 10), 5: (30, 5)}
    water, organic = {}, {}
    for n, (acid, added) in mixtures.items():
        c = 2 * acid / (1.2 * 20 + acid + added)
        water[f"mixture_{n}"] = round(c * 10 / 0.5, 2)
        organic[f"mixture_{n}"] = round(1.2 * c * 10 / 0.5, 2)

    def titrate(prefix, name, name_si, text):
        return [
            step(f"{prefix}_pipette", (f"Take 10 cm³ of the {name} layer", f"{name_si} ස්තරයෙන් 10 cm³ ගන්න"),
                 text, "pipette", "pour", "conical_flask", look("clear")),
            step(f"{prefix}_titrate", (f"Titrate the {name} layer", f"{name_si} ස්තරය අනුමාපනය කරන්න"),
                 ("Add 3 drops of phenolphthalein. Titrate with 0.50 mol dm⁻³ NaOH to the first lasting pink.",
                  "ෆිනෝප්තලීන් බිංදු 3ක් එක් කර 0.50 mol dm⁻³ NaOH සමඟ ස්ථිර රෝස පැහැයක් එන තෙක් අනුමාපනය කරන්න."),
                 "burette", "titrate", "conical_flask", look("pale_pink")),
        ]  # fmt: skip

    return practical(
        38,
        ("Distribution coefficient of ethanoic acid between water and butanol",
         "ජලය හා බියුටනෝල් අතර එතනොයික් අම්ලයේ ව්‍යාප්ති සංගුණකය"),
        12, [125, 126, 127],
        [("To examine how a solute dissolves and distributes itself in two immiscible liquids.",
          "එකිනෙක මිශ්‍ර නොවන ද්‍රව දෙකක ද්‍රාව්‍යයක් දිය වී ව්‍යාප්ත වන අයුරු පරීක්ෂා කිරීම.")],
        ("At constant temperature, the ratio of the solute concentrations in the two layers is constant: "
         "the distribution coefficient KD.",
         "නියත උෂ්ණත්වයේදී ස්තර දෙකේ ද්‍රාව්‍ය සාන්ද්‍රණ අතර අනුපාතය නියත වේ: එය ව්‍යාප්ති සංගුණකය KD ය."),
        ("The simulated titres conserve the ethanoic acid added and use a teaching value of KD; they are "
         "not NIE results. The handbook title says 2-butanol but its procedure uses butan-1-ol, which is "
         "followed here. The last mixture is printed as 4 and is called 5 here.",
         "අනුකරණය කළ අගයන් එක් කළ අම්ල ප්‍රමාණය සංරක්ෂණය කරන අතර KD සඳහා ඉගැන්වීමේ අගයක් භාවිත කරයි; "
         "ඒවා NIE ප්‍රතිඵල නොවේ. අත්පොතේ මාතෘකාවේ 2-බියුටනෝල් සඳහන් වුවද ක්‍රමයේ බියුටන්-1-ඕල් ඇති "
         "බැවින් එය භාවිත කර ඇත. අවසන් මිශ්‍රණය 4 ලෙස මුද්‍රිත වුවද මෙහි 5 ලෙස දැක්වේ."),
        [("Butan-1-ol is flammable: keep flames away.", "බියුටන්-1-ඕල් දැවෙනසුලුය: ගිනිදැල් ඈත් කරන්න.")],
        [("Butan-1-ol", "බියුටන්-1-ඕල්"), ("2 mol dm⁻³ ethanoic acid", "2 mol dm⁻³ එතනොයික් අම්ලය"),
         ("0.50 mol dm⁻³ NaOH", "0.50 mol dm⁻³ NaOH"), ("Phenolphthalein", "ෆිනෝප්තලීන්")],
        [("What does the 'distribution coefficient' mean? Explain with the equilibrium equation.",
          "'ව්‍යාප්ති සංගුණකය' යනු කුමක්ද? සමතුලිත සමීකරණය සමඟ පහදන්න.")],
        [("Why must the immiscible layers be separated before the ethanoic acid is titrated?",
          "එතනොයික් අම්ලය අනුමාපනය කිරීමට පෙර ස්තර වෙන් කළ යුත්තේ ඇයි?")],
        ["separating_funnel", "burette", "retort_stand", "conical_flask", "pipette", "measuring_cylinder", "dropper"],
        [sample(f"mixture_{n}", (f"Mixture {n}: 20 cm³ butanol, {a} cm³ acid, {w} cm³ water",
                                 f"මිශ්‍රණය {n}: බියුටනෝල් 20 cm³, අම්ලය {a} cm³, ජලය {w} cm³"))
         for n, (a, w) in mixtures.items()],
        [test("partition", ("Shake, separate and titrate", "සොලවා, වෙන් කර, අනුමාපනය"), [
            step("measure", ("Measure the mixture", "මිශ්‍රණය මැන ගන්න"),
                 ("Measure the butanol, ethanoic acid and water of the chosen mixture into the separating funnel.",
                  "තෝරාගත් මිශ්‍රණයේ බියුටනෝල්, එතනොයික් අම්ලය හා ජලය මැන බේරුම් පුනීලයට දමන්න."),
                 "measuring_cylinder", "pour", "separating_funnel", look("clear", "pale_yellow", "two_layers")),
            step("shake", ("Shake for 5 minutes", "මිනිත්තු 5ක් සොලවන්න"),
                 ("Shake vigorously for about 5 minutes so the acid reaches both layers.",
                  "අම්ලය ස්තර දෙකටම පැතිරෙන සේ මිනිත්තු 5ක් පමණ තදින් සොලවන්න."),
                 "separating_funnel", "mix", None, look("white", visual="cloudy")),
            step("settle", ("Let the layers separate", "ස්තර වෙන් වීමට තබන්න"),
                 ("Rest the funnel. Butan-1-ol is the top layer and water is the bottom layer.",
                  "පුනීලය නිසලව තබන්න. ඉහළ ස්තරය බියුටන්-1-ඕල් ද පහළ ස්තරය ජලය ද වේ."),
                 "separating_funnel", "separate", None, look("clear", "pale_yellow", "two_layers")),
            *titrate("organic", "butanol", "බියුටනෝල්",
                     ("Pipette 10 cm³ of the upper layer into the flask and add about 25 cm³ of water.",
                      "ඉහළ ස්තරයෙන් 10 cm³ ප්ලාස්කුවට දමා ජලය 25 cm³ පමණ එක් කරන්න.")),
            *titrate("aqueous", "water", "ජල",
                     ("Use a second pipette to take 10 cm³ of the lower layer. Add 25 cm³ of water.",
                      "දෙවන පිපෙට්ටුවකින් පහළ ස්තරයෙන් 10 cm³ ගෙන ජලය 25 cm³ එක් කරන්න.")),
            step("observe", ("Compare the ratios", "අනුපාත සසඳන්න"),
                 ("Work out KD and repeat with the other mixtures.", "KD ගණනය කර අනෙක් මිශ්‍රණ සමඟ නැවත කරන්න."),
                 "separating_funnel", "observe"),
        ])],
        [outcome(f"mixture_{n}", "partition",
                 ("Both layers contain acid. The ratio of concentrations is nearly the same for every mixture.",
                  "ස්තර දෙකේම අම්ලය ඇත. සෑම මිශ්‍රණයකම සාන්ද්‍රණ අනුපාතය ආසන්න වශයෙන් සමාන වේ."), "pale_pink")
         for n in mixtures],
        layout="titration",
        readings=[
            reading("organic_titre", ("NaOH for 10 cm³ of butanol layer", "බියුටනෝල් ස්තරයේ 10 cm³ සඳහා NaOH"),
                    "cm³", 0, 50, 2, "organic_titrate", "burette", organic),
            reading("aqueous_titre", ("NaOH for 10 cm³ of water layer", "ජල ස්තරයේ 10 cm³ සඳහා NaOH"),
                    "cm³", 0, 50, 2, "aqueous_titrate", "burette", water),
        ],
        results=[
            result("organic", ("[CH₃COOH] in butanol", "බියුටනෝල් හි [CH₃COOH]"), "mol dm⁻³", 0.05,
                   [term("organic_titre")], ("c = 0.50 × V ÷ 10", "c = 0.50 × V ÷ 10")),
            result("aqueous", ("[CH₃COOH] in water", "ජලයේ [CH₃COOH]"), "mol dm⁻³", 0.05,
                   [term("aqueous_titre")], ("c = 0.50 × V ÷ 10", "c = 0.50 × V ÷ 10")),
            result("distribution", ("Distribution coefficient KD", "ව්‍යාප්ති සංගුණකය KD"), "", 1,
                   [term("organic_titre"), term("aqueous_titre", power=-1)],
                   ("KD = [CH₃COOH] in butanol ÷ [CH₃COOH] in water",
                    "KD = බියුටනෝල් හි [CH₃COOH] ÷ ජලයේ [CH₃COOH]")),
        ],
        equations=["CH₃COOH(aq) ⇌ CH₃COOH(butan-1-ol)", "CH₃COOH + NaOH → CH₃COONa + H₂O"],
        capacities={"burette": 50, "pipette": 10},
    )  # fmt: skip


def exp39():
    metals = {"copper": ("Copper", "තඹ", "Cu", 0), "lead": ("Lead", "ඊයම්", "Pb", 1),
              "magnesium": ("Magnesium", "මැග්නීසියම්", "Mg", 4), "iron": ("Iron", "යකඩ", "Fe", 2)}  # fmt: skip
    metal_colours = {"copper": "orange", "lead": "grey", "magnesium": "white", "iron": "grey"}
    # Position in the reactivity series used only to say which pairs react.
    ions = {
        "zinc": ("ZnSO₄", "Zn", 3, "clear", "grey", ("zinc", "සින්ක්")),
        "iron_ii": ("FeSO₄", "Fe", 2, "pale_green", "black", ("iron", "යකඩ")),
        "copper_ii": ("CuSO₄", "Cu", 0, "blue", "brown", ("copper", "තඹ")),
        "lead_ii": ("Pb(NO₃)₂", "Pb", 1, "clear", "grey", ("lead", "ඊයම්")),
        "magnesium_ii": ("MgSO₄", "Mg", 4, "clear", None, ("magnesium", "මැග්නීසියම්")),
        "sodium_i": ("Na₂SO₄", "Na", 5, "clear", None, ("sodium", "සෝඩියම්")),
    }
    outcomes = []
    for m, (name, name_si, symbol, rank) in metals.items():
        for i, (formula, _, ion_rank, colour, coat, (metal, metal_si)) in ions.items():
            if rank > ion_rank:
                final = {"copper_ii": "pale_green" if m == "iron" else "clear", "iron_ii": "clear"}.get(i, colour)
                fade = {"copper_ii": (" The blue colour fades.", " නිල් පැහැය අඩු වේ."),
                        "iron_ii": (" The green colour fades.", " කොළ පැහැය අඩු වේ.")}.get(i, ("", ""))
                outcomes.append(outcome(m, i, (
                    f"{name} in {formula}: {metal} is deposited on the metal.{fade[0]} {symbol} is more reactive.",
                    f"{formula} හි {name_si}: ලෝහය මත {metal_si} තැන්පත් වේ.{fade[1]} {symbol} වඩා ප්‍රතික්‍රියාශීලීය."),
                    final, coat, "metal_coating"))  # fmt: skip
            else:
                outcomes.append(outcome(m, i, (f"{name} in {formula}: no reaction (NR).",
                                               f"{formula} හි {name_si}: ප්‍රතික්‍රියාවක් නැත (NR)."), colour))  # fmt: skip
    return practical(
        39,
        ("Relative positions of common metals in the electrochemical series",
         "විද්‍යුත් රසායනික ශ්‍රේණියේ සුලබ ලෝහවල සාපේක්ෂ පිහිටීම"),
        13, [128, 129],
        [("To observe displacement reactions among metals and metal ions.",
          "ලෝහ හා ලෝහ අයන අතර විස්ථාපන ප්‍රතික්‍රියා නිරීක්ෂණය."),
         ("To arrange metals in order of reactivity.", "ලෝහ ප්‍රතික්‍රියාශීලීතාව අනුව පෙළගැස්වීම."),
         ("To determine the relative position of metals in the electrochemical series.",
          "විද්‍යුත් රසායනික ශ්‍රේණියේ ලෝහවල සාපේක්ෂ පිහිටීම නිර්ණය කිරීම.")],
        ("A more reactive metal is oxidized and reduces the ions of a less reactive metal.",
         "වඩා ප්‍රතික්‍රියාශීලී ලෝහය ඔක්සිකරණය වී අඩු ප්‍රතික්‍රියාශීලී ලෝහයක අයන ඔක්සිහරණය කරයි."),
        ("Shows displacement only. Slow side reactions, such as magnesium with water, are not modelled.",
         "විස්ථාපනය පමණක් පෙන්වයි. මැග්නීසියම් ජලය සමඟ වැනි මන්දගාමී අතුරු ප්‍රතික්‍රියා ඇතුළත් නැත."),
        [("If a chemical touches the skin, wash it off with large amounts of water.",
          "රසායන ද්‍රව්‍යයක් සමේ ගැටුණහොත් ජලය විශාල ප්‍රමාණයකින් සෝදන්න."),
         ("Lead nitrate is toxic: collect the waste separately.", "ලෙඩ් නයිට්‍රේට් විෂ සහිතයි: අපද්‍රව්‍ය වෙනම එකතු කරන්න.")],
        [("Small pieces of copper, lead, magnesium and iron", "තඹ, ඊයම්, මැග්නීසියම් හා යකඩ කුඩා කැබලි"),
         ("1.0 mol dm⁻³ solutions of ZnSO₄, FeSO₄, CuSO₄, Pb(NO₃)₂, MgSO₄ and Na₂SO₄",
          "ZnSO₄, FeSO₄, CuSO₄, Pb(NO₃)₂, MgSO₄ හා Na₂SO₄ 1.0 mol dm⁻³ ද්‍රාවණ")],
        [("Write the half-reactions for Mg(s) with Al₂(SO₄)₃(aq), which gives Al(s) and MgSO₄(aq).",
          "Al(s) හා MgSO₄(aq) දෙන Mg(s) හා Al₂(SO₄)₃(aq) ප්‍රතික්‍රියාවේ අර්ධ ප්‍රතික්‍රියා ලියන්න."),
         ("Magnesium is more reactive than aluminium. Which pair shows this: Mg(s) with Al₂(SO₄)₃(aq), or "
          "Al(s) with MgSO₄(aq)?",
          "මැග්නීසියම් ඇලුමිනියම් වලට වඩා ප්‍රතික්‍රියාශීලීය. මෙය පෙන්වන්නේ කුමන යුගලයද: Mg(s) හා "
          "Al₂(SO₄)₃(aq), නැතහොත් Al(s) හා MgSO₄(aq)?")],
        [("Which metal reacts with most of the solutions, and which with fewest? Rank the metals.",
          "වැඩිම ද්‍රාවණ ගණනක් සමඟත් අඩුම ගණනක් සමඟත් ප්‍රතික්‍රියා කරන ලෝහ මොනවාද? ලෝහ පෙළගස්වන්න."),
         ("Write balanced equations for the reactions of the most active metal tested.",
          "පරීක්ෂා කළ වඩාත්ම ක්‍රියාශීලී ලෝහයේ ප්‍රතික්‍රියා සඳහා තුලිත සමීකරණ ලියන්න.")],
        ["test_tube", "reagent_bottle", "measuring_cylinder", "stopwatch"],
        [sample(k, (f"{v[0]} ({v[2]})", f"{v[1]} ({v[2]})"), metal_colours[k], "metal") for k, v in metals.items()],
        [test(i, (v[0], v[0]), [
            step("clean", ("Clean the tube and add the metal", "නළය පිරිසිදු කර ලෝහය දමන්න"),
                 ("Clean the test tube with distilled water, label it and put in a small piece of the metal.",
                  "නළය ආසවනය කළ ජලයෙන් සෝදා, නම් කර, ලෝහ කැබැල්ලක් දමන්න."), "test_tube", "prepare", None, look("clear")),
            step("add", ("Add the metal ion solution", "ලෝහ අයන ද්‍රාවණය එක් කරන්න"),
                 (f"Add 5 cm³ of 1.0 mol dm⁻³ {v[0]}.", f"1.0 mol dm⁻³ {v[0]} 5 cm³ එක් කරන්න."),
                 "measuring_cylinder", "pour", "test_tube", look(v[3])),
            step("wait", ("Wait 5–10 minutes", "මිනිත්තු 5–10ක් රැඳී සිටින්න"),
                 ("Watch for 5–10 minutes for any sign of reaction.",
                  "ප්‍රතික්‍රියාවක ලකුණු සඳහා මිනිත්තු 5–10ක් නිරීක්ෂණය කරන්න."), "stopwatch", "observe", "test_tube"),
            step("observe", ("Record the result", "ප්‍රතිඵලය සටහන් කරන්න"),
                 ("Record what you see. If nothing changes, write NR.",
                  "දකින දේ සටහන් කරන්න. වෙනසක් නැත්නම් NR ලියන්න."), "test_tube", "observe"),
        ]) for i, v in ions.items()],
        outcomes,
        equations=["Mg(s) + Cu²⁺(aq) → Mg²⁺(aq) + Cu(s)"],
    )  # fmt: skip


def exp40():
    return practical(
        40,
        ("Preparation of the standard Ag(s), AgCl(s) | Cl⁻(aq) electrode",
         "සම්මත Ag(s), AgCl(s) | Cl⁻(aq) ඉලෙක්ට්‍රෝඩය සකස් කිරීම"),
        13, [130, 131, 132, 133],
        [("To understand how the standard Ag(s), AgCl(s) | Cl⁻(aq) electrode is prepared.",
          "සම්මත Ag(s), AgCl(s) | Cl⁻(aq) ඉලෙක්ට්‍රෝඩය සකස් කරන ක්‍රමය අවබෝධ කර ගැනීම.")],
        ("Reference electrodes have a defined, stable potential. Silver–silver chloride electrodes are "
         "common because they are easy to prepare and handle.",
         "යොමු ඉලෙක්ට්‍රෝඩවලට නිශ්චිත ස්ථායී විභවයක් ඇත. රිදී–රිදී ක්ලෝරයිඩ් ඉලෙක්ට්‍රෝඩ සෑදීම හා "
         "හැසිරවීම පහසු නිසා සුලබව භාවිත වේ."),
        ("Shows the preparation only. Electrode potentials are not measured.",
         "සකස් කිරීම පමණක් පෙන්වයි. ඉලෙක්ට්‍රෝඩ විභව මැනීමක් සිදු නොවේ."),
        [("Concentrated HNO₃ is extremely corrosive. Wear eye protection.",
          "සාන්ද්‍ර HNO₃ අතිශය විඛාදකයි. ඇස් ආරක්ෂක පළඳින්න."),
         ("The soldering iron is hot: use it only with your teacher.", "පෑස්සුම් යකඩය උණුසුම්ය: ගුරුවරයා සමඟ පමණක් භාවිත කරන්න.")],
        [("Saturated KCl solution and 3 mol dm⁻³ KCl", "සංතෘප්ත KCl ද්‍රාවණය හා 3 mol dm⁻³ KCl"),
         ("Concentrated HNO₃", "සාන්ද්‍ර HNO₃"), ("Agar gel, silver wire, pencil graphite", "ඒගාර් ජෙල්, රිදී කම්බි, පැන්සල් මිනිරන්")],
        [("What is a standard electrode?", "සම්මත ඉලෙක්ට්‍රෝඩයක් යනු කුමක්ද?"),
         ("Write the anode, cathode and cell reactions for a standard hydrogen electrode connected to a "
          "Zn/Zn²⁺ electrode.",
          "Zn/Zn²⁺ ඉලෙක්ට්‍රෝඩයකට සම්බන්ධ සම්මත හයිඩ්‍රජන් ඉලෙක්ට්‍රෝඩයක ඇනෝඩ, කැතෝඩ හා කෝෂ ප්‍රතික්‍රියා ලියන්න.")],
        [("Discuss the limitations of the Ag/AgCl electrode you made.",
          "ඔබ සෑදූ Ag/AgCl ඉලෙක්ට්‍රෝඩයේ සීමා සාකච්ඡා කරන්න."),
         ("Why must the concentration of the KCl filling stay unchanged?",
          "පිරවූ KCl ද්‍රාවණයේ සාන්ද්‍රණය නොවෙනස්ව තැබිය යුත්තේ ඇයි?"),
         ("What happens to the potential if 3 mol dm⁻³ KCl replaces saturated KCl?",
          "සංතෘප්ත KCl වෙනුවට 3 mol dm⁻³ KCl යෙදූ විට විභවයට කුමක් වේද?")],
        ["beaker", "electrode", "power_supply", "measuring_cylinder", "reagent_bottle", "boiling_tube", "water_bath"],
        [sample("silver", ("Silver wire", "රිදී කම්බිය"), "clear")],
        [test("prepare_electrode", ("Prepare the electrode", "ඉලෙක්ට්‍රෝඩය සකස් කිරීම"), [
            step("clean", ("Clean the silver wire", "රිදී කම්බිය පිරිසිදු කරන්න"),
                 ("Sand a 5 cm silver wire, solder circuit wire to one end, then wash the other end with "
                  "concentrated HNO₃ and distilled water.",
                  "රිදී කම්බි 5 cm ක් වැලි කඩදාසියෙන් මැද, එක් කෙළවරකට පරිපථ කම්බිය පාස්සා, අනෙක් කෙළවර "
                  "සාන්ද්‍ර HNO₃ හා ආසවනය කළ ජලයෙන් සෝදන්න."), "reagent_bottle", "prepare", "electrode"),
            step("electrolyte", ("Prepare dilute KCl", "තනුක KCl සකසන්න"),
                 ("Mix 20 cm³ of 3 mol dm⁻³ KCl with 40 cm³ of deionized water in a 100 cm³ beaker.",
                  "100 cm³ බීකරයක 3 mol dm⁻³ KCl 20 cm³ හා අයන ඉවත් කළ ජලය 40 cm³ මිශ්‍ර කරන්න."),
                 "measuring_cylinder", "pour", "beaker", look("clear")),
            step("connect", ("Connect the electrodes", "ඉලෙක්ට්‍රෝඩ සම්බන්ධ කරන්න"),
                 ("Dip 3 cm of the silver wire and a pencil sharpened at both ends. Connect silver to "
                  "positive and the pencil to negative.",
                  "රිදී කම්බියෙන් 3 cm ක් ද දෙපස උල් කළ පැන්සලක් ද ගිල්වන්න. රිදී ධන අග්‍රයට ද පැන්සල "
                  "සෘණ අග්‍රයට ද සම්බන්ධ කරන්න."), "electrode", "prepare", "beaker"),
            step("electrolyse", ("Raise the voltage", "වෝල්ටීයතාව වැඩි කරන්න"),
                 ("Increase the voltage until bubbles appear. Wait a few minutes until the silver is brown "
                  "with AgCl, then disconnect.",
                  "බුබුළු පෙනෙන තෙක් වෝල්ටීයතාව වැඩි කරන්න. AgCl නිසා රිදී දුඹුරු වන තෙක් මිනිත්තු "
                  "කිහිපයක් තබා විසන්ධි කරන්න."), "power_supply", "electrolyse", "electrode",
                 look("clear", "brown", "metal_coating")),
            step("agar", ("Set the agar plug", "ඒගාර් ඇබය සකසන්න"),
                 ("Heat agar with 3 mol dm⁻³ KCl, fill about 2 cm of a 7 cm pen casing and cool for 24 hours.",
                  "ඒගාර් 3 mol dm⁻³ KCl සමඟ රත් කර, 7 cm පෑන් කවරයක 2 cm පමණ පුරවා පැය 24ක් සිසිල් වීමට තබන්න."),
                 "water_bath", "heat", "boiling_tube"),
            step("assemble", ("Assemble and seal", "එකලස් කර මුද්‍රා කරන්න"),
                 ("Fill the casing with saturated KCl, insert the coated wire and seal the top.",
                  "කවරය සංතෘප්ත KCl වලින් පුරවා, ආලේපිත කම්බිය ඇතුළු කර ඉහළ කෙළවර මුද්‍රා කරන්න."),
                 "electrode", "prepare", "boiling_tube"),
            step("observe", ("Inspect the electrode", "ඉලෙක්ට්‍රෝඩය පරීක්ෂා කරන්න"),
                 ("Check the brown AgCl coating and the seal.", "දුඹුරු AgCl ආලේපනය හා මුද්‍රාව පරීක්ෂා කරන්න."),
                 "electrode", "observe"),
        ])],
        [outcome("silver", "prepare_electrode",
                 ("The silver wire becomes brown as AgCl forms on it. The finished Ag(s), AgCl(s) | Cl⁻(aq) "
                  "electrode is sealed in saturated KCl.",
                  "AgCl සෑදෙන විට රිදී කම්බිය දුඹුරු වේ. නිමි Ag(s), AgCl(s) | Cl⁻(aq) ඉලෙක්ට්‍රෝඩය සංතෘප්ත KCl "
                  "තුළ මුද්‍රා කර ඇත."), "clear", "brown", "metal_coating")],
        equations=["Ag(s) + Cl⁻(aq) → AgCl(s) + e⁻"],
        capacities={"beaker": 100},
    )  # fmt: skip


def exp41():
    # Theoretical yield with the handbook's assumptions: 25 cm3 × 80 % ÷ 221.3 cm3 mol-1 lauric
    # acid, weighed as sodium laurate (222.3 g mol-1).
    theoretical = 25 * 0.8 / 221.3 * 222.3
    return practical(
        41,
        ("Preparation of a soap sample in the laboratory", "විද්‍යාගාරයේදී සබන් සාම්පලයක් සකස් කිරීම"),
        14, [134, 135, 136, 137],
        [("To learn the skills required for producing soap under laboratory conditions.",
          "විද්‍යාගාර තත්ත්ව යටතේ සබන් නිෂ්පාදනයට අවශ්‍ය කුසලතා ඉගෙනීම.")],
        ("Saponification hydrolyses the esters in an oil with a base, giving soap (a carboxylate salt) and "
         "glycerol.",
         "සැපොනීකරණයේදී තෙලේ ඇති එස්ටර භෂ්මයක් මගින් ජල විච්ඡේදනය වී සබන් (කාබොක්සිලේට් ලවණය) හා "
         "ග්ලිසරෝල් ලැබේ."),
        ("The dry mass is a simulated teaching value. The theoretical yield uses the handbook's assumption "
         "of 80% lauric acid.",
         "වියළි ස්කන්ධය අනුකරණය කළ ඉගැන්වීමේ අගයකි. සෛද්ධාන්තික ඵලදාව සඳහා අත්පොතේ 80% ලෝරික් අම්ල "
         "උපකල්පනය භාවිත කරයි."),
        [("Concentrated NaOH is extremely caustic and corrosive. Wear eye protection.",
          "සාන්ද්‍ර NaOH අතිශය දාහක හා විඛාදකයි. ඇස් ආරක්ෂක පළඳින්න."),
         ("Ethanol is flammable: heat only in the water bath.", "එතනෝල් දැවෙනසුලුය: ජල තාපකයේ පමණක් රත් කරන්න.")],
        [("Coconut oil, 25 cm³", "පොල්තෙල්, 25 cm³"), ("Ethanol, 20 cm³", "එතනෝල්, 20 cm³"),
         ("6 mol dm⁻³ NaOH, 25 cm³", "6 mol dm⁻³ NaOH, 25 cm³"), ("Saturated NaCl, 150 cm³", "සංතෘප්ත NaCl, 150 cm³")],
        [("Write the reaction for the hydrolysis of an ester.", "එස්ටරයක ජල විච්ඡේදන ප්‍රතික්‍රියාව ලියන්න."),
         ("List the main constituents of coconut oil.", "පොල්තෙල්වල ප්‍රධාන සංඝටක ලැයිස්තුගත කරන්න."),
         ("How do detergents differ structurally from soap?", "ක්ෂාලක ව්‍යුහාත්මකව සබන් වලින් වෙනස් වන්නේ කෙසේද?")],
        [("Explain the action of ethanol in this process.", "මෙම ක්‍රියාවලියේ එතනෝල්වල කාර්යය පහදන්න."),
         ("Calculate the mass of precipitate when 1 g of sodium laurate reacts with excess CaCl₂.",
          "සෝඩියම් ලෝරේට් 1 g වැඩිපුර CaCl₂ සමඟ ප්‍රතික්‍රියා කළ විට ලැබෙන අවක්ෂේප ස්කන්ධය ගණනය කරන්න."),
         ("What is the main by-product, and where is it used?", "ප්‍රධාන අතුරු ඵලය කුමක්ද? එය භාවිත වන්නේ කොහේද?")],
        ["conical_flask", "measuring_cylinder", "glass_rod", "water_bath", "burner", "ice_bath", "filter_flask", "balance"],
        [sample("coconut_oil", ("Coconut oil", "පොල්තෙල්"), "pale_yellow")],
        [test("saponify", ("Make and collect the soap", "සබන් සාදා එකතු කිරීම"), [
            step("measure", ("Mix oil, ethanol and NaOH", "තෙල්, එතනෝල් හා NaOH මිශ්‍ර කරන්න"),
                 ("Put 25 cm³ of oil, 20 cm³ of ethanol and 25 cm³ of 6 mol dm⁻³ NaOH in the flask.",
                  "තෙල් 25 cm³, එතනෝල් 20 cm³ හා 6 mol dm⁻³ NaOH 25 cm³ ප්ලාස්කුවට දමන්න."),
                 "measuring_cylinder", "pour", "conical_flask", look("clear", "pale_yellow", "two_layers")),
            step("stir", ("Stir the mixture", "මිශ්‍රණය කලතන්න"),
                 ("Stir with a glass rod until the layers mix.", "ස්තර මිශ්‍ර වන තෙක් වීදුරු කූරකින් කලතන්න."),
                 "glass_rod", "mix", "conical_flask", look("pale_yellow", visual="cloudy")),
            step("heat", ("Heat for 10–15 minutes", "මිනිත්තු 10–15ක් රත් කරන්න"),
                 ("Heat in a boiling water bath, stirring all the time, until it becomes a paste.",
                  "තලපයක් වන තෙක් දිගටම කලතමින් නටන ජල තාපකයක රත් කරන්න."), "water_bath", "heat",
                 "conical_flask", look("white", visual="cloudy")),
            step("cool", ("Cool in the ice bath", "අයිස් තාපකයේ සිසිල් කරන්න"),
                 ("Move the flask from the hot bath into the ice bath.", "ප්ලාස්කුව උණු තාපකයෙන් අයිස් තාපකයට මාරු කරන්න."),
                 "ice_bath", "cool", "conical_flask"),
            step("salt", ("Salt out the soap", "ලුණු මගින් සබන් වෙන් කරන්න"),
                 ("Add 150 cm³ of saturated NaCl so the soap separates.", "සබන් වෙන් වන සේ සංතෘප්ත NaCl 150 cm³ එක් කරන්න."),
                 "measuring_cylinder", "pour", "conical_flask", look("clear", "white", "precipitate")),
            step("filter", ("Filter the soap", "සබන් පෙරන්න"),
                 ("Filter through a weighed filter paper in a Buchner funnel.",
                  "කිරන ලද පෙරහන් කඩදාසියක් සහිත බුක්නර් පුනීලයෙන් පෙරන්න."), "filter_flask", "filter", "conical_flask"),
            step("weigh", ("Dry and weigh", "වියළා කිරා ගන්න"),
                 ("Press the soap dry with paper towels, weigh it and subtract the filter paper.",
                  "කඩදාසි තුවා වලින් තෙරපා වියළා කිරා, පෙරහන් කඩදාසියේ ස්කන්ධය අඩු කරන්න."), "balance", "weigh"),
            step("observe", ("Work out the efficiency", "කාර්යක්ෂමතාව ගණනය කරන්න"),
                 ("Compare your mass of soap with the theoretical yield.",
                  "ඔබේ සබන් ස්කන්ධය සෛද්ධාන්තික ඵලදාව සමඟ සසඳන්න."), "balance", "observe"),
        ])],
        [outcome("coconut_oil", "saponify",
                 ("The oily layers become a white paste. Salt solution separates solid white soap, which is "
                  "filtered and dried.",
                  "තෙල් ස්තර සුදු තලපයක් බවට පත් වේ. ලුණු ද්‍රාවණය මගින් ඝන සුදු සබන් වෙන් වන අතර එය පෙරා "
                  "වියළා ගනී."), "clear", "white", "precipitate")],
        readings=[reading("soap_mass", ("Mass of dry soap", "වියළි සබන් ස්කන්ධය"), "g", 0, 40, 1, "weigh", "balance", 15.8)],
        results=[result("efficiency", ("Efficiency of the process", "ක්‍රියාවලියේ කාර්යක්ෂමතාව"), "%",
                        round(100 / theoretical, 4), [term("soap_mass")],
                        (f"Theoretical yield = 25 × 0.80 ÷ 221.3 × 222.3 = {theoretical:.1f} g; "
                         "efficiency = mass ÷ theoretical × 100",
                         f"සෛද්ධාන්තික ඵලදාව = 25 × 0.80 ÷ 221.3 × 222.3 = {theoretical:.1f} g; "
                         "කාර්යක්ෂමතාව = ස්කන්ධය ÷ සෛද්ධාන්තික × 100"))],
        equations=["(RCOO)₃C₃H₅ + 3NaOH → 3RCOONa + C₃H₅(OH)₃"],
        capacities={"conical_flask": 250},
    )  # fmt: skip


def exp42():
    return practical(
        42,
        ("Extraction of essential oils by steam distillation", "හුමාල ආසවනයෙන් සගන්ධ තෙල් නිස්සාරණය"),
        14, [138, 139, 140],
        [("To develop the skills required to extract essential oils from natural sources.",
          "ස්වාභාවික ප්‍රභව වලින් සගන්ධ තෙල් නිස්සාරණය කිරීමේ කුසලතා වර්ධනය කිරීම.")],
        ("Two immiscible liquids boil together when their vapour pressures add up to atmospheric pressure. "
         "The oil therefore distils below 100 °C and does not decompose.",
         "එකිනෙක මිශ්‍ර නොවන ද්‍රව දෙකක වාෂ්ප පීඩන එකතුව වායුගෝලීය පීඩනයට සමාන වූ විට එකට නටයි. එබැවින් "
         "තෙල් 100 °C ට අඩු උෂ්ණත්වයකදී වියෝජනය නොවී ආසවනය වේ."),
        ("The temperature and masses are simulated teaching values; oil yield depends on the plant material.",
         "උෂ්ණත්වය හා ස්කන්ධ අනුකරණය කළ ඉගැන්වීමේ අගයන්ය; තෙල් ඵලදාව ශාක ද්‍රව්‍යය මත රඳා පවතී."),
        [EYE, ("Dichloromethane and diethyl ether vapours are harmful and ether is flammable. Use a heating "
               "mantle, never a flame, in week 2.",
               "ඩයික්ලෝරොමීතේන් හා ඩයිඑතිල් ඊතර් වාෂ්ප හානිකර අතර ඊතර් දැවෙනසුලුය. දෙවන සතියේ ගිනිදැල් නොව "
               "තාපන ආවරණයක් භාවිත කරන්න.")],
        [("Cinnamon, clove, or lemon or orange peel: 5.0 g", "කුරුඳු, කරාබුනැටි, හෝ දෙහි/දොඩම් පොතු: 5.0 g"),
         ("Dichloromethane or diethyl ether", "ඩයික්ලෝරොමීතේන් හෝ ඩයිඑතිල් ඊතර්"),
         ("Anhydrous sodium sulfate (drying agent)", "නිර්ජලීය සෝඩියම් සල්ෆේට් (වියළන කාරකය)")],
        [("Explain how steam distillation is used to isolate essential oils.",
          "සගන්ධ තෙල් වෙන් කිරීමට හුමාල ආසවනය භාවිත කරන අයුරු පහදන්න."),
         ("Why is steam distillation preferred over regular distillation?",
          "සාමාන්‍ය ආසවනයට වඩා හුමාල ආසවනය සුදුසු වන්නේ ඇයි?")],
        [("Why does the distillate first appear cloudy?", "ආසුතය මුලින් වළාකුළු සහිතව පෙනෙන්නේ ඇයි?"),
         ("What is a drying agent and how does it work?", "වියළන කාරකයක් යනු කුමක්ද? එය ක්‍රියා කරන්නේ කෙසේද?"),
         ("If another oil has half the vapour pressure at 100 °C, how does the distillate needed per mole change?",
          "වෙනත් තෙලක 100 °C හි වාෂ්ප පීඩනය අඩක් නම් මවුලයකට අවශ්‍ය ආසුත ප්‍රමාණය වෙනස් වන්නේ කෙසේද?")],
        ["mortar", "round_flask", "burner", "thermometer", "condenser", "beaker", "separating_funnel", "balance"],
        [sample("cinnamon", ("Cinnamon", "කුරුඳු"), "pale_brown")],
        [test("distil", ("Distil and extract", "ආසවනය හා නිස්සාරණය"), [
            step("grind", ("Grind 5.0 g of spice", "කුළුබඩු 5.0 g අඹරන්න"),
                 ("Weigh 5.0 g and grind it with the mortar and pestle.", "5.0 g කිරා වංගෙඩියේ අඹරන්න."),
                 "mortar", "mix"),
            step("load", ("Load the flask", "ප්ලාස්කුවට දමන්න"),
                 ("Put the sample and 50 cm³ of distilled water in the 250 cm³ round-bottomed flask.",
                  "සාම්පලය හා ආසවනය කළ ජලය 50 cm³, 250 cm³ වට පතුල් ප්ලාස්කුවට දමන්න."), "beaker", "pour",
                 "round_flask", look("pale_brown")),
            step("water_on", ("Turn on the condenser water", "කන්ඩෙන්සර් ජලය විවෘත කරන්න"),
                 ("Start a slow flow of water through the condenser.", "කන්ඩෙන්සරය හරහා සෙමින් ජලය ගලා යාමට සලස්වන්න."),
                 "condenser", "prepare"),
            step("distil", ("Distil gently", "සෙමින් ආසවනය කරන්න"),
                 ("Boil gently, about 1 drop every 2–3 seconds. Record the temperature at the first drop.",
                  "තත්පර 2–3 කට බිංදුවක් වන සේ සෙමින් නටවන්න. පළමු බිංදුවේදී උෂ්ණත්වය සටහන් කරන්න."),
                 "burner", "distil", "round_flask", look("pale_brown", visual="bubbles")),
            step("collect", ("Collect about 30 cm³", "30 cm³ පමණ එකතු කරන්න"),
                 ("Stop when about 30 cm³ of cloudy distillate has collected.",
                  "වළාකුළු සහිත ආසුතය 30 cm³ පමණ එකතු වූ විට නවත්වන්න."), "beaker", "observe"),
            step("extract", ("Extract the oil", "තෙල් නිස්සාරණය කරන්න"),
                 ("Shake the distillate with 10 cm³ of solvent, let the layers separate and keep the organic "
                  "layer. Do this three times.",
                  "ආසුතය ද්‍රාවකයේ 10 cm³ සමඟ සොලවා, ස්තර වෙන් වූ පසු කාබනික ස්තරය ගන්න. තුන් වරක් කරන්න."),
                 "separating_funnel", "separate", "beaker"),
            step("weigh_flask", ("Weigh the empty flask", "හිස් ප්ලාස්කුව කිරා ගන්න"),
                 ("Dry the organic layer with anhydrous sodium sulfate. Weigh a small flask before adding it.",
                  "කාබනික ස්තරය නිර්ජලීය සෝඩියම් සල්ෆේට් වලින් වියළන්න. එය දැමීමට පෙර කුඩා ප්ලාස්කුවක් කිරන්න."),
                 "balance", "weigh"),
            step("weigh_oil", ("Remove the solvent and weigh", "ද්‍රාවකය ඉවත් කර කිරා ගන්න"),
                 ("Distil off the solvent on a steam bath, dry the outside and weigh the flask with the oil.",
                  "හුමාල තාපකයක් මත ද්‍රාවකය ආසවනය කර, පිටත වියළා තෙල් සහිත ප්ලාස්කුව කිරන්න."),
                 "balance", "weigh"),
            step("observe", ("Work out the yield", "ඵලදාව ගණනය කරන්න"),
                 ("Compare the mass of oil with the 5.0 g of spice.", "තෙල් ස්කන්ධය කුළුබඩු 5.0 g සමඟ සසඳන්න."),
                 "balance", "observe"),
        ])],
        [outcome("cinnamon", "distil",
                 ("A cloudy distillate collects below 100 °C. After extraction and drying, a small amount of "
                  "fragrant oil is left.",
                  "100 °C ට අඩු උෂ්ණත්වයේදී වළාකුළු සහිත ආසුතයක් ලැබේ. නිස්සාරණයෙන් හා වියළීමෙන් පසු සුවඳැති "
                  "තෙල් ස්වල්පයක් ඉතිරි වේ."), "pale_brown", visual="bubbles")],
        readings=[
            reading("temperature", ("Temperature at the first drop", "පළමු බිංදුවේදී උෂ්ණත්වය"), "°C", 80, 105, 0,
                    "distil", "thermometer", 99),
            reading("flask_mass", ("Mass of the empty flask", "හිස් ප්ලාස්කුවේ ස්කන්ධය"), "g", 1, 500, 2,
                    "weigh_flask", "balance", 52.31),
            reading("oil_flask_mass", ("Mass of the flask with oil", "තෙල් සහිත ප්ලාස්කුවේ ස්කන්ධය"), "g", 1, 500, 2,
                    "weigh_oil", "balance", 52.39),
        ],
        results=[
            result("oil_mass", ("Mass of essential oil", "සගන්ධ තෙල් ස්කන්ධය"), "g", 1,
                   [term("oil_flask_mass", "flask_mass")], ("flask with oil − empty flask", "තෙල් සහිත ප්ලාස්කුව − හිස් ප්ලාස්කුව")),
            result("yield", ("Yield from 5.0 g", "5.0 g කින් ඵලදාව"), "%", 20, [term("oil_flask_mass", "flask_mass")],
                   ("mass of oil ÷ 5.0 × 100", "තෙල් ස්කන්ධය ÷ 5.0 × 100")),
        ],
        capacities={"round_flask": 250},
    )  # fmt: skip


def exp43():
    return practical(
        43,
        ("Preparation of biodiesel", "ජෛව ඩීසල් සකස් කිරීම"),
        14, [141, 142],
        [("To prepare an environmentally friendly liquid fuel.", "පරිසර හිතකාමී ද්‍රව ඉන්ධනයක් සකස් කිරීම."),
         ("To understand the advantages of biodiesel.", "ජෛව ඩීසල්වල වාසි අවබෝධ කර ගැනීම.")],
        ("NaOH and methanol form methoxide, which attacks the carbonyl carbon of the oil to give methyl "
         "esters. Glycerol is the main by-product.",
         "NaOH හා මෙතනෝල් මගින් මෙතොක්සයිඩ් සෑදී තෙලේ කාබනයිල් කාබනයට පහර දී මෙතිල් එස්ටර දෙයි. ප්‍රධාන "
         "අතුරු ඵලය ග්ලිසරෝල් ය."),
        ("The handbook procedure does not print the volume of methanol; ask your teacher. Yield is not "
         "calculated.",
         "අත්පොතේ ක්‍රමයේ මෙතනෝල් පරිමාව මුද්‍රණය කර නැත; ගුරුවරයාගෙන් විමසන්න. ඵලදාව ගණනය නොකරයි."),
        [EYE, ("Methanol is toxic and flammable. NaOH is corrosive.", "මෙතනෝල් විෂ සහිත හා දැවෙනසුලුය. NaOH විඛාදකය.")],
        [("Vegetable oil (used or unused), 100 cm³", "එළවළු තෙල් (භාවිත කළ හෝ නොකළ), 100 cm³"),
         ("NaOH, 0.5 g", "NaOH, 0.5 g"), ("Methanol", "මෙතනෝල්")],
        [("List the advantages and disadvantages of biodiesel.", "ජෛව ඩීසල්වල වාසි හා අවාසි ලැයිස්තුගත කරන්න.")],
        [("30 cm³ of oil (900 g mol⁻¹, 0.92 g cm⁻³) reacts with 8 cm³ of methanol (0.79 g cm⁻³). Which is the "
          "limiting reagent?",
          "තෙල් 30 cm³ (900 g mol⁻¹, 0.92 g cm⁻³) මෙතනෝල් 8 cm³ (0.79 g cm⁻³) සමඟ ප්‍රතික්‍රියා කරයි. සීමාකාරී "
          "ප්‍රතිකාරකය කුමක්ද?"),
         ("List industries that use glycerine as a starting material.", "ග්ලිසරින් ආරම්භක ද්‍රව්‍යය ලෙස ගන්නා කර්මාන්ත ලැයිස්තුගත කරන්න.")],
        ["conical_flask", "glass_rod", "beaker", "water_bath", "thermometer", "separating_funnel", "burner", "balance"],
        [sample("oil", ("Unused vegetable oil", "භාවිත නොකළ එළවළු තෙල්"), "pale_yellow")],
        [test("transesterify", ("Make and test biodiesel", "ජෛව ඩීසල් සාදා පරීක්ෂා කිරීම"), [
            step("weigh", ("Weigh 0.5 g of NaOH", "NaOH 0.5 g කිරා ගන්න"),
                 ("Weigh 0.5 g of NaOH into the 250 cm³ flask.", "250 cm³ ප්ලාස්කුවට NaOH 0.5 g කිරා දමන්න."),
                 "balance", "weigh", "conical_flask"),
            step("dissolve", ("Dissolve NaOH in methanol", "NaOH මෙතනෝල්හි දිය කරන්න"),
                 ("Add the methanol and stir vigorously until all the NaOH dissolves.",
                  "මෙතනෝල් එක් කර NaOH සියල්ල දියවන තෙක් තදින් කලතන්න."), "glass_rod", "mix", "conical_flask", look("clear")),
            step("warm", ("Warm the oil to 40 °C", "තෙල් 40 °C දක්වා උණුසුම් කරන්න"),
                 ("Warm 100 cm³ of oil to about 40 °C in the beaker. Filter and dry used oil first.",
                  "බීකරයේ තෙල් 100 cm³ 40 °C පමණ දක්වා උණුසුම් කරන්න. භාවිත කළ තෙල් නම් පළමුව පෙරා ජලය ඉවත් කරන්න."),
                 "water_bath", "heat", "beaker"),
            step("combine", ("Add the oil and keep stirring", "තෙල් එක් කර දිගටම කලතන්න"),
                 ("Pour the warm oil into the flask while stirring until two layers appear.",
                  "ස්තර දෙකක් පෙනෙන තෙක් කලතමින් උණු තෙල් ප්ලාස්කුවට වත් කරන්න."), "beaker", "pour", "conical_flask",
                 look("orange", "pale_yellow", "two_layers")),
            step("separate", ("Separate the layers", "ස්තර වෙන් කරන්න"),
                 ("Transfer to the separating funnel. The top layer is methyl ester (biodiesel); the bottom "
                  "layer is glycerol.",
                  "බේරුම් පුනීලයට දමන්න. ඉහළ ස්තරය මෙතිල් එස්ටරය (ජෛව ඩීසල්) ය; පහළ ස්තරය ග්ලිසරෝල් ය."),
                 "separating_funnel", "separate", "conical_flask", look("orange", "pale_yellow", "two_layers")),
            step("burn", ("Burn a soaked paper strip", "පොඟවන ලද කඩදාසි තීරුවක් දවන්න"),
                 ("Soak half a paper strip in the top layer, burn it and watch how fast it burns.",
                  "කඩදාසි තීරුවකින් අඩක් ඉහළ ස්තරයේ පොඟවා, දවා එය දැවෙන වේගය නිරීක්ෂණය කරන්න."), "burner", "heat"),
            step("observe", ("Record the observations", "නිරීක්ෂණ සටහන් කරන්න"),
                 ("Write down the appearance of the layers and how the paper burned.",
                  "ස්තරවල පෙනුම හා කඩදාසිය දැවුණු අයුරු ලියන්න."), "separating_funnel", "observe"),
        ])],
        [outcome("oil", "transesterify",
                 ("Two layers form: pale biodiesel on top and glycerol below. The soaked part of the paper "
                  "burns as a fuel.",
                  "ස්තර දෙකක් සෑදේ: ඉහළින් ලා පැහැ ජෛව ඩීසල් ද පහළින් ග්ලිසරෝල් ද වේ. පොඟවන ලද කඩදාසි කොටස "
                  "ඉන්ධනයක් ලෙස දැවේ."), "orange", "pale_yellow", "two_layers")],
        equations=["oil (triglyceride) + 3CH₃OH → 3 methyl ester + glycerol   (NaOH catalyst)"],
        capacities={"conical_flask": 250, "beaker": 250, "separating_funnel": 250},
    )  # fmt: skip


def exp44():
    return practical(
        44,
        ("Percentage of acetic acid in vinegar", "විනාකිරිවල ඇසිටික් අම්ල ප්‍රතිශතය නිර්ණය"),
        14, [143, 144, 145],
        [("To find the molarity and the percentage by mass of acetic acid in vinegar by titration with NaOH.",
          "NaOH සමඟ අනුමාපනයෙන් විනාකිරිවල ඇසිටික් අම්ලයේ මවුලිකතාව හා ස්කන්ධ ප්‍රතිශතය සෙවීම.")],
        ("At the equivalence point the moles of NaOH added equal the moles of acetic acid in the sample.",
         "සමකතා ලක්ෂ්‍යයේදී එක් කළ NaOH මවුල ගණන සාම්පලයේ ඇසිටික් අම්ල මවුල ගණනට සමාන වේ."),
        ("The burette readings are simulated teaching values for a typical table vinegar.",
         "බියුරෙට්ටු පාඨාංක සාමාන්‍ය විනාකිරි සඳහා අනුකරණය කළ ඉගැන්වීමේ අගයන්ය."),
        [EYE], [("0.2 mol dm⁻³ standardized NaOH", "0.2 mol dm⁻³ ප්‍රාමාණික NaOH"), ("Vinegar, 5.00 cm³", "විනාකිරි, 5.00 cm³"),
                ("Phenolphthalein indicator", "ෆිනෝප්තලීන් දර්ශකය")],
        [("Write the balanced equation for CH₃COOH with NaOH. Label the conjugate acid–base pairs.",
          "CH₃COOH හා NaOH තුලිත සමීකරණය ලියා සංයුග්මක අම්ල–භෂ්ම යුගල නම් කරන්න."),
         ("Explain the difference between the end point and the equivalence point.",
          "අන්ත ලක්ෂ්‍යය හා සමකතා ලක්ෂ්‍යය අතර වෙනස පහදන්න."),
         ("Name an indicator suitable for this titration.", "මෙම අනුමාපනයට සුදුසු දර්ශකයක් නම් කරන්න.")],
        [("What is the effect of blowing out the last drop from the volumetric pipette?",
          "පරිමාමිතික පිපෙට්ටුවේ අවසන් බිංදුව පිඹීමේ බලපෑම කුමක්ද?"),
         ("What is the effect of an air bubble leaving the burette tip during the titration?",
          "අනුමාපනය අතරතුර බියුරෙට්ටු තුඩෙන් වායු බුබුලක් ඉවත් වීමේ බලපෑම කුමක්ද?"),
         ("How many grams of acetic acid are in a 500 cm³ bottle, from your result?",
          "ඔබේ ප්‍රතිඵලය අනුව 500 cm³ බෝතලයක ඇසිටික් අම්ලය ග්‍රෑම් කීයක් තිබේද?")],
        ["burette", "retort_stand", "conical_flask", "pipette", "funnel", "dropper", "measuring_cylinder"],
        [sample("vinegar", ("Vinegar", "විනාකිරි"), "clear")],
        [test("titrate", ("Titrate with NaOH", "NaOH සමඟ අනුමාපනය"), [
            step("rinse", ("Rinse the burette", "බියුරෙට්ටුව සෝදන්න"),
                 ("Rinse with distilled water, then with about 5 cm³ of the NaOH solution.",
                  "ආසවනය කළ ජලයෙන් ද පසුව NaOH ද්‍රාවණ 5 cm³ කින් පමණ ද සෝදන්න."), "burette", "prepare"),
            step("fill_burette", ("Fill and zero the burette", "බියුරෙට්ටුව පුරවා ශුන්‍ය කරන්න"),
                 ("Fill above the zero mark, remove air bubbles and run down to 0.00 cm³. Read at eye level.",
                  "ශුන්‍ය සලකුණට ඉහළින් පුරවා, වායු බුබුළු ඉවත් කර 0.00 cm³ දක්වා අඩු කරන්න. ඇස් මට්ටමින් කියවන්න."),
                 "funnel", "pour", "burette"),
            step("pipette", ("Pipette 5.00 cm³ of vinegar", "විනාකිරි 5.00 cm³ පිපෙට් කරන්න"),
                 ("Touch the tip to the flask wall and let it drain completely.",
                  "තුඩ ප්ලාස්කු බිත්තියට තබා සම්පූර්ණයෙන් ගලා යාමට ඉඩ දෙන්න."), "pipette", "pour", "conical_flask", look("clear")),
            step("indicator", ("Add indicator and water", "දර්ශකය හා ජලය එක් කරන්න"),
                 ("Add a few drops of phenolphthalein and about 10 cm³ of distilled water.",
                  "ෆිනෝප්තලීන් බිංදු කිහිපයක් හා ආසවනය කළ ජලය 10 cm³ පමණ එක් කරන්න."), "dropper", "add",
                 "conical_flask", look("clear")),
            step("titrate", ("Titrate to a lasting faint pink", "ස්ථිර ලා රෝස වන තෙක් අනුමාපනය කරන්න"),
                 ("Swirl the flask and add NaOH dropwise until a faint pink stays. Read the burette.",
                  "ප්ලාස්කුව කලතමින්, ලා රෝස පැහැය රැඳෙන තෙක් NaOH බිංදු වශයෙන් එක් කරන්න. පාඨාංකය ගන්න."),
                 "burette", "titrate", "conical_flask", look("pale_pink")),
            step("observe", ("Calculate and repeat", "ගණනය කර නැවත කරන්න"),
                 ("Work out the concentration, then repeat twice with new 5 cm³ samples.",
                  "සාන්ද්‍රණය ගණනය කර නව 5 cm³ සාම්පල සමඟ තවත් දෙවරක් කරන්න."), "burette", "observe"),
        ])],
        [outcome("vinegar", "titrate",
                 ("The colourless mixture turns faint permanent pink at the end point.",
                  "අන්ත ලක්ෂ්‍යයේදී අවර්ණ මිශ්‍රණය ස්ථිර ලා රෝස පැහැයක් ගනී."), "pale_pink")],
        layout="titration",
        readings=[
            reading("initial", ("Initial burette reading", "ආරම්භක බියුරෙට්ටු පාඨාංකය"), "cm³", 0, 50, 2,
                    "fill_burette", "burette", 0),
            reading("final", ("Final burette reading", "අවසාන බියුරෙට්ටු පාඨාංකය"), "cm³", 0, 50, 2, "titrate",
                    "burette", 16.7),
        ],
        results=[
            result("volume", ("NaOH used", "වැය වූ NaOH"), "cm³", 1, [term("final", "initial")],
                   ("final − initial reading", "අවසාන − ආරම්භක පාඨාංකය")),
            result("molarity", ("[CH₃COOH] in vinegar", "විනාකිරිවල [CH₃COOH]"), "mol dm⁻³", 0.04,
                   [term("final", "initial")], ("c = 0.2 × V ÷ 5.00", "c = 0.2 × V ÷ 5.00")),
            result("percentage", ("Acetic acid (w/v)", "ඇසිටික් අම්ලය (w/v)"), "%", 0.24, [term("final", "initial")],
                   ("c × 60 g mol⁻¹ ÷ 10", "c × 60 g mol⁻¹ ÷ 10")),
        ],
        equations=["CH₃COOH(aq) + NaOH(aq) → CH₃COONa(aq) + H₂O(l)"],
        capacities={"burette": 50, "pipette": 5, "conical_flask": 100},
    )  # fmt: skip


def exp45():
    return practical(
        45,
        ("Dissolved oxygen in water by the Winkler method", "වින්ක්ලර් ක්‍රමයෙන් ජලයේ දියවූ ඔක්සිජන් නිර්ණය"),
        14, [146, 147, 148],
        [("To determine the level of dissolved oxygen in a sample of water using the Winkler method.",
          "වින්ක්ලර් ක්‍රමයෙන් ජල සාම්පලයක දියවූ ඔක්සිජන් මට්ටම නිර්ණය කිරීම.")],
        ("Dissolved oxygen is fixed on site by a manganese precipitate. Acid then releases iodine, which is "
         "titrated with thiosulfate.",
         "දියවූ ඔක්සිජන් එම ස්ථානයේදීම මැංගනීස් අවක්ෂේපයක් ලෙස ස්ථාවර කරයි. ඉන්පසු අම්ලය මගින් නිදහස් වන "
         "අයඩීන් තයෝසල්ෆේට් සමඟ අනුමාපනය කරයි."),
        ("The titres are simulated teaching values. The handbook text does not print the titrated volume; "
         "200 cm³ is taken from its diagram on page 148. The small volumes of reagent added are ignored.",
         "අනුමාපන අගයන් අනුකරණය කළ ඉගැන්වීමේ අගයන්ය. අත්පොතේ පාඨයේ අනුමාපන පරිමාව නැති බැවින් 148 පිටුවේ "
         "රූපයේ ඇති 200 cm³ ගෙන ඇත. එක් කළ කුඩා ප්‍රතිකාරක පරිමා නොසලකා හරී."),
        [EYE, ("50% H₂SO₄ and the alkaline iodide solution are corrosive.", "50% H₂SO₄ හා භාෂ්මික අයඩයිඩ් ද්‍රාවණය විඛාදකය.")],
        [("3 mol dm⁻³ MnCl₂", "3 mol dm⁻³ MnCl₂"), ("4 mol dm⁻³ KI in 8 mol dm⁻³ NaOH", "8 mol dm⁻³ NaOH හි 4 mol dm⁻³ KI"),
         ("50% H₂SO₄ and starch indicator", "50% H₂SO₄ හා පිෂ්ට දර්ශකය"), ("0.18 mol dm⁻³ Na₂S₂O₃", "0.18 mol dm⁻³ Na₂S₂O₃"),
         ("0.00167 mol dm⁻³ KIO₃ standard solution", "0.00167 mol dm⁻³ KIO₃ සම්මත ද්‍රාවණය")],
        [("Why is the dissolved oxygen content of environmental water important?",
          "පරිසර ජලයේ දියවූ ඔක්සිජන් ප්‍රමාණය වැදගත් වන්නේ ඇයි?"),
         ("What favours an increased value of dissolved oxygen in water?", "ජලයේ දියවූ ඔක්සිජන් වැඩි වීමට හේතු වන්නේ මොනවාද?"),
         ("What main types of pollutant affect the dissolved oxygen level?",
          "දියවූ ඔක්සිජන් මට්ටමට බලපාන ප්‍රධාන දූෂක වර්ග මොනවාද?")],
        [("Does the dissolved oxygen level depend on the time of sample collection? Why?",
          "දියවූ ඔක්සිජන් මට්ටම සාම්පල ගන්නා වේලාව මත රඳා පවතීද? ඇයි?"),
         ("Why is it important to fix the sample on site soon after collection?",
          "සාම්පලය එකතු කළ වහාම එම ස්ථානයේදීම ස්ථාවර කිරීම වැදගත් වන්නේ ඇයි?")],
        ["stoppered_bottle", "pipette", "burette", "retort_stand", "conical_flask", "dropper", "reagent_bottle"],
        [sample("tap_water", ("Tap water", "නළ ජලය"), "clear")],
        [test("winkler", ("Fix, standardize and titrate", "ස්ථාවර කර, ප්‍රාමාණික කර, අනුමාපනය"), [
            step("collect", ("Collect the water sample", "ජල සාම්පලය එකතු කරන්න"),
                 ("Rinse the bottle twice with the sample, fill it slowly without bubbles and stopper it.",
                  "බෝතලය සාම්පලයෙන් දෙවරක් සෝදා, බුබුළු නොමැතිව සෙමින් පුරවා ඇබය වසන්න."), "stoppered_bottle", "prepare"),
            step("fix", ("Fix the oxygen", "ඔක්සිජන් ස්ථාවර කරන්න"),
                 ("With the pipette tip below the surface, add 1 cm³ of MnCl₂ and 1 cm³ of alkaline KI. A "
                  "precipitate forms.",
                  "පිපෙට්ටු තුඩ ජලය තුළ ගිල්වා MnCl₂ 1 cm³ හා භාෂ්මික KI 1 cm³ එක් කරන්න. අවක්ෂේපයක් සෑදේ."),
                 "pipette", "pour", "stoppered_bottle", look("clear", "brown", "precipitate")),
            step("iodate", ("Prepare the KIO₃ standard", "KIO₃ සම්මතය සකසන්න"),
                 ("Put 10.00 cm³ of KIO₃, 1 cm³ of H₂SO₄ and 1 cm³ of KI in the flask. Cover and keep in the "
                  "dark for 5–10 minutes.",
                  "KIO₃ 10.00 cm³, H₂SO₄ 1 cm³ හා KI 1 cm³ ප්ලාස්කුවට දමන්න. වසා මිනිත්තු 5–10ක් අඳුරේ තබන්න."),
                 "pipette", "pour", "conical_flask", look("brown")),
            step("standard_pale", ("Titrate to pale yellow", "ලා කහ වන තෙක් අනුමාපනය කරන්න"),
                 ("Add Na₂S₂O₃ until the solution is pale yellow.", "ද්‍රාවණය ලා කහ වන තෙක් Na₂S₂O₃ එක් කරන්න."),
                 "burette", "titrate", "conical_flask", look("pale_yellow")),
            step("standard_starch", ("Add starch", "පිෂ්ටය එක් කරන්න"),
                 ("Add a few drops of starch. The solution turns blue.", "පිෂ්ට බිංදු කිහිපයක් එක් කරන්න. ද්‍රාවණය නිල් වේ."),
                 "dropper", "add", "conical_flask", look("deep_blue")),
            step("standard_end", ("Titrate to colourless", "අවර්ණ වන තෙක් අනුමාපනය කරන්න"),
                 ("Continue until the blue just disappears. Record the volume for the standard.",
                  "නිල් පැහැය නැති වන තෙක් දිගටම කරන්න. සම්මතය සඳහා පරිමාව සටහන් කරන්න."), "burette", "titrate",
                 "conical_flask", look("clear")),
            step("acidify", ("Acidify the water sample", "ජල සාම්පලය ආම්ලික කරන්න"),
                 ("Add 1 cm³ of 50% H₂SO₄ to the bottle and invert it a few times. It turns deep yellow.",
                  "බෝතලයට 50% H₂SO₄ 1 cm³ එක් කර කිහිප වරක් පෙරළන්න. තද කහ පැහැ වේ."), "reagent_bottle", "add",
                 "stoppered_bottle", look("yellow")),
            step("transfer", ("Measure 200 cm³ of the sample", "සාම්පලයෙන් 200 cm³ ගන්න"),
                 ("Transfer 200 cm³ of the yellow sample to a clean titration flask.",
                  "කහ සාම්පලයෙන් 200 cm³ පිරිසිදු අනුමාපන ප්ලාස්කුවකට දමන්න."), "stoppered_bottle", "pour",
                 "conical_flask", look("yellow")),
            step("sample_end", ("Titrate the sample", "සාම්පලය අනුමාපනය කරන්න"),
                 ("Titrate to pale straw, add starch, then continue until the blue disappears. Record the volume.",
                  "ලා පිදුරු පැහැය දක්වා අනුමාපනය කර, පිෂ්ටය එක් කර, නිල් පැහැය නැති වන තෙක් කරන්න. පරිමාව සටහන් කරන්න."),
                 "burette", "titrate", "conical_flask", look("clear")),
            step("observe", ("Work out the dissolved oxygen", "දියවූ ඔක්සිජන් ගණනය කරන්න"),
                 ("Compare the value with other water samples.", "අගය වෙනත් ජල සාම්පල සමඟ සසඳන්න."), "burette", "observe"),
        ])],
        [outcome("tap_water", "winkler",
                 ("A brown precipitate fixes the oxygen. Acid gives a deep yellow iodine solution, and the blue "
                  "starch colour disappears at the end point.",
                  "දුඹුරු අවක්ෂේපයක් ඔක්සිජන් ස්ථාවර කරයි. අම්ලය තද කහ අයඩීන් ද්‍රාවණයක් දෙන අතර අන්ත ලක්ෂ්‍යයේදී "
                  "පිෂ්ටයේ නිල් පැහැය නැති වේ."), "clear")],
        layout="titration",
        readings=[
            reading("standard_titre", ("Na₂S₂O₃ for 10.00 cm³ of KIO₃", "KIO₃ 10.00 cm³ සඳහා Na₂S₂O₃"), "cm³", 0.01, 50, 2,
                    "standard_end", "burette", 0.56),
            reading("sample_titre", ("Na₂S₂O₃ for 200 cm³ of sample", "සාම්පල 200 cm³ සඳහා Na₂S₂O₃"), "cm³", 0.01, 50, 2,
                    "sample_end", "burette", 1.11),
        ],
        results=[
            result("thiosulfate", ("Exact [Na₂S₂O₃]", "නිවැරදි [Na₂S₂O₃]"), "mol dm⁻³", 0.1002,
                   [term("standard_titre", power=-1)],
                   ("c = 6 × 0.00167 × 10.00 ÷ V (6 mol S₂O₃²⁻ per mol IO₃⁻)",
                    "c = 6 × 0.00167 × 10.00 ÷ V (IO₃⁻ මවුලයකට S₂O₃²⁻ මවුල 6)")),
            result("oxygen", ("Dissolved oxygen", "දියවූ ඔක්සිජන්"), "mg dm⁻³", 4.008,
                   [term("sample_titre"), term("standard_titre", power=-1)],
                   ("DO = c × V ÷ 4 × 32 000 ÷ 200 (4 mol S₂O₃²⁻ per mol O₂)",
                    "DO = c × V ÷ 4 × 32 000 ÷ 200 (O₂ මවුලයකට S₂O₃²⁻ මවුල 4)")),
        ],
        equations=["IO₃⁻ + 5I⁻ + 6H⁺ → 3I₂ + 3H₂O", "I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻"],
        capacities={"burette": 50},
    )  # fmt: skip


def main() -> None:
    practicals = [exp31(), exp32(), exp33(), exp34(), exp35(), exp36(), exp37(), exp38(), exp39(),
                  exp40(), exp41(), exp42(), exp43(), exp44(), exp45()]  # fmt: skip
    OUT.write_text(json.dumps(practicals, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
