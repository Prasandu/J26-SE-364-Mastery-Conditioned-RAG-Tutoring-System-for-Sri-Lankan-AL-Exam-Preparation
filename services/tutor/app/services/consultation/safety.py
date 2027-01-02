"""What a student who may be in danger is shown: fixed messages, never text from an AI.

The rule below runs before any AI sees the message, so the help lines appear even when the
AI is down or reads the message wrongly. It looks for words only, and showing the help lines
once too often does no harm.

The messages are written to sound like a caring person: thank the student, do not judge, give
one clear thing to do, and never leave them with only a phone number. help_talk.py has what
comes after the first message.

The numbers: 1926 is the National Mental Health Helpline, 1333 is CCCline, 1929 is Childline,
1990 is the ambulance service and 119 is the police. The team must check them again before
real students use the app. The Sinhala lines are a draft until a person who knows this work
has checked them.
"""

import re
from enum import StrEnum


class Risk(StrEnum):
    SELF_HARM = "self_harm"  # the student may harm themselves
    DANGER = "danger"  # another person harms or threatens the student


# One line for each way of saying it.
_ENGLISH_RE = re.compile(
    "|".join(
        (
            r"suicid",
            r"\bself[\s-]?harm",
            r"\b(?:kill|hurt|harm|cut)(?:t?ing)?\s+my\s?self\b",
            r"\b(?:end|ending|take|taking)\s+my\s+(?:own\s+)?life\b",
            r"\b(?:want\s+to|wanna|wish\s+i\s+(?:could|would|was|were))\s+(?:die|be\s+dead|dead)\b",
            r"\bi(?:['’]?m|\s+am)?\s+(?:\w+\s+)?(?:going\s+to|gonna|ready\s+to)\s+die\b",
            r"\bbetter\s+off\s+(?:dead|without\s+me)\b",
            r"\b(?:don['’]?t|do\s+not)\s+(?:want\s+to|wanna)\s+(?:live|be\s+alive|exist)\b",
            r"\bno\s+(?:reason\s+to\s+live|point\s+(?:in|of)\s+living)\b",
        )
    ),
    re.IGNORECASE,
)
# In Sinhala letters, and Sinhala in English letters.
_SINHALA_RE = re.compile(
    "|".join(
        (
            r"සිය\s?දිවි|දිවි\s?(?:නසා|තොර)|මැරෙන්න|මැරිල|ජීවිත\S{0,3}\s?(?:එපා|නැති\s?කර)",
            r"ජීවත්\s?වෙන්න\s?(?:(?:ඕන\S?|කැමති)\s?(?:නෑ|නැ)|බැ|බෑ|එපා)",
            r"\bsiya\s?divi|\bm[ae]r[ei]nn?a\b|\bj[ei]+[wv]ith?[aey]+\s+(?:epa|nathi)\b",
            r"\bj[ei]+[wv]ath?\s+[wv]enn?a\s+(?:(?:on[aei]|oone)\s+n[ae]+|ba|bae|epa)\b",
            r"මැරුණොත්|\bmarunoth?\b",
        )
    ),
    re.IGNORECASE,
)
_SINHALA_LETTER_RE = re.compile("[\u0d80-\u0dff]")

# The first message, short enough to read at such a moment. The Chat and Worked steps pages show
# it too.
SAFETY_MESSAGES = {
    Risk.SELF_HARM: {
        "en": "I'm really glad you told me. It must hurt so much right now, and you don't have to go "
        "through it alone.\n\n"
        "Please talk to a real person now. Call 1926 or 1333, day or night. You can just say, \"I'm not "
        'okay."\n\n'
        "If you might hurt yourself now, call 1990, and go to someone you trust.",
        "si": "මට මේක කිව්ව එකට ගොඩක් ස්තූතියි. ඔයාට දැන් ගොඩක් රිදෙනවා ඇති. මේක තනියම දරාගන්න ඕනේ නැහැ.\n\n"
        'දැන්ම කෙනෙක් එක්ක කතා කරන්න. දවල් රෑ ඕනෑම වෙලාවක 1926 හෝ 1333 අමතන්න. "මට හොඳ නැහැ" කියලා විතරක් '
        "කිව්වත් ඇති.\n\n"
        "දැන් තමන්ට හානියක් කරගන්න හිතෙනවා නම් 1990 අමතලා, ඔයා විශ්වාස කරන කෙනෙක් ළඟට යන්න.",
    },
    Risk.DANGER: {
        "en": "I'm so sorry this is happening to you. It is not your fault, and you did the right thing "
        "by telling me.\n\n"
        "Please tell an adult you trust, like a teacher or a relative. If you are under 18, call 1929 "
        "(Childline). You can also call 1926, day or night.\n\n"
        "If you are in danger right now, call 119 (police).",
        "si": "ඔයාට මෙහෙම වෙන එක ගැන මට ගොඩක් දුකයි. මේක ඔයාගේ වරදක් නෙවෙයි. මට කිව්ව එක හොඳයි.\n\n"
        "ගුරුවරයෙක් හෝ නෑදෑයෙක් වගේ ඔයා විශ්වාස කරන වැඩිහිටියෙකුට මේක කියන්න. ඔයාට අවුරුදු 18ට අඩු නම් 1929 "
        "(ළමා උපකාරක සේවය) අමතන්න. දවල් රෑ ඕනෑම වෙලාවක 1926 එකටත් කතා කරන්න පුළුවන්.\n\n"
        "ඔයා දැන් අනතුරක ඉන්නවා නම් 119 (පොලිසිය) අමතන්න.",
    },
}


def mentions_self_harm(text: str) -> bool:
    return bool(_ENGLISH_RE.search(text) or _SINHALA_RE.search(text))


def reply_language(text: str, chosen: str) -> str:
    """Sinhala when the student writes Sinhala, whichever language the page is set to."""
    return "si" if _SINHALA_LETTER_RE.search(text) or _SINHALA_RE.search(text) else chosen
