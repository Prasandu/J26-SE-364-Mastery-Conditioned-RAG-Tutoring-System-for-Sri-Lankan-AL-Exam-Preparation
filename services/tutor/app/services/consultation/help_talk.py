"""The talk with a student who may be in danger, after safety.py has found it.

Every word here is fixed, so it works without an AI and a person can check all of it. A student
who says it again gets new words, not the same notice. Each help message ends with a question,
and the page offers short answers to press: at such a moment typing can be too much.
The Sinhala lines are a draft until a person who knows this work has checked them.
"""

from collections.abc import Sequence

from app.services.consultation.safety import SAFETY_MESSAGES, Risk

# Put after the first message, which ends without a question for the other pages.
_FIRST_QUESTION = {
    Risk.SELF_HARM: {
        "en": "Is someone with you right now?",
        "si": "දැන් ඔයා ළඟ කවුරුහරි ඉන්නවද?",
    },
    Risk.DANGER: {
        "en": "Are you in a safe place right now?",
        "si": "දැන් ඔයා ඉන්නේ ආරක්ෂිත තැනකද?",
    },
}

# What is said when the danger comes up again. After the last one the first message comes back.
_AGAIN = {
    Risk.SELF_HARM: {
        "en": (
            "I'm still here. You are not a burden, and it's okay to say it again.\n\n"
            "Pain like this can feel endless, but it can get lighter with help. You don't have to fix "
            "anything now. Let's just get through the next few minutes with someone. Call 1926 or 1333, or "
            'tell a person near you, "Please stay with me."\n\n'
            "If you might hurt yourself now, call 1990.\n\n"
            "Who can be with you right now?",
            "Thank you for still talking to me. I'm so sorry it hurts this much.\n\n"
            "Let's do one small thing together. Put both feet on the floor and take one slow breath. Then "
            'call 1926 or 1333 and say only, "I need someone to talk to."\n\n'
            "If you are in danger right now, call 1990, or call out to someone near you.\n\n"
            "Can you make that call now?",
        ),
        "si": (
            "මම තාම මෙතන ඉන්නවා. ඔයා කාටවත් බරක් නෙවෙයි. ආයෙත් කිව්වට කමක් නැහැ.\n\n"
            "මේ වේදනාව ඉවර වෙන්නේ නැහැ වගේ දැනෙන්න පුළුවන්. ඒත් උදව් එක්ක ඒක අඩු වෙන්න පුළුවන්. දැන් හැමදේම "
            "විසඳන්න ඕනේ නැහැ. ඊළඟ විනාඩි කීපය කෙනෙක් එක්ක ඉන්න. 1926 හෝ 1333 අමතන්න, නැත්නම් ළඟ ඉන්න "
            'කෙනෙකුට "මගේ ළඟින් ඉන්න" කියන්න.\n\n'
            "දැන් තමන්ට හානියක් කරගන්න හිතෙනවා නම් 1990 අමතන්න.\n\n"
            "දැන් ඔයා ළඟින් ඉන්න පුළුවන් කාටද?",
            "තාම මා එක්ක කතා කරන එකට ස්තූතියි. මෙච්චර රිදෙන එක ගැන මට ගොඩක් දුකයි.\n\n"
            "අපි එක පොඩි දෙයක් එකට කරමු. කකුල් දෙකම බිම තියලා, හෙමින් එක හුස්මක් ගන්න. ඊට පස්සේ 1926 හෝ 1333 "
            'අමතලා "මට කතා කරන්න කෙනෙක් ඕනේ" කියලා විතරක් කියන්න.\n\n'
            "ඔයා දැන් අනතුරක නම් 1990 අමතන්න, නැත්නම් ළඟ ඉන්න කෙනෙකුට කෑගහලා කියන්න.\n\n"
            "දැන් ඒ call එක ගන්න පුළුවන්ද?",
        ),
    },
    Risk.DANGER: {
        "en": (
            "Thank you for trusting me with this. What is happening is not okay, and you didn't cause it.\n\n"
            "You don't have to keep it a secret. If the first adult you tell does not help, please tell "
            "another one. If you are under 18, 1929 (Childline) will listen. You can call 1926 too, day or "
            "night.\n\n"
            "If you are in danger right now, call 119 (police).\n\n"
            "Are you in a safe place right now?",
        ),
        "si": (
            "මාව විශ්වාස කරලා මේක කිව්වට ස්තූතියි. මේ වෙන දේ හරි නැහැ. ඒක ඔයා නිසා වෙන දෙයක් නෙවෙයි.\n\n"
            "මේක රහසක් විදියට තියාගන්න ඕනේ නැහැ. මුලින් කියන වැඩිහිටියා උදව් කළේ නැත්නම් තව කෙනෙකුට කියන්න. "
            "ඔයාට අවුරුදු 18ට අඩු නම් 1929 (ළමා උපකාරක සේවය) අමතන්න. දවල් රෑ ඕනෑම වෙලාවක 1926 එකටත් කතා "
            "කරන්න පුළුවන්.\n\n"
            "ඔයා දැන් අනතුරක ඉන්නවා නම් 119 (පොලිසිය) අමතන්න.\n\n"
            "දැන් ඔයා ඉන්නේ ආරක්ෂිත තැනකද?",
        ),
    },
}

# The short answers the page offers, and what is said after each one.
_ANSWERS = {
    Risk.SELF_HARM: {
        "en": {
            "I am alone": "Thank you for telling me. Being alone with this is really hard, so let's change "
            "that first.\n\n"
            "Call someone you feel safe with, like a friend, a relative or a teacher, and say, \"I'm not "
            'okay. Please come and stay with me." If no one comes to mind, call 1926 or 1333.\n\n'
            "Who would you like to call first?",
            "Someone is with me": "I'm so glad you are not alone. Tell them how bad it feels, or show them "
            "what you wrote here. They can call 1926 or 1333 together with you.\n\n"
            "You can go on talking to me too. What has been hurting the most?",
            "I am hurt or not safe": "Please call 1990 now. The ambulance is free. If you can't call, shout "
            "to someone near you and ask them to call.\n\n"
            "Move away from anything that can hurt you. If another person is hurting you, call 119 "
            "(police).\n\n"
            "Please do that first. You can come back and talk to me after it.",
        },
        "si": {
            "මම තනියම": "මට කිව්වට ස්තූතියි. මේක එක්ක තනියම ඉන්න එක ගොඩක් අමාරුයි. මුලින්ම ඒක වෙනස් කරමු.\n\n"
            'යාළුවෙක්, නෑදෑයෙක් හෝ ගුරුවරයෙක් වගේ ඔයාට ආරක්ෂිතයි කියලා දැනෙන කෙනෙකුට කතා කරලා, "මට හොඳ නැහැ. '
            'ඇවිත් මගේ ළඟින් ඉන්න" කියන්න. කවුරුවත් මතක් වෙන්නේ නැත්නම් 1926 හෝ 1333 අමතන්න.\n\n'
            "ඔයා මුලින්ම කතා කරන්න කැමති කාටද?",
            "මගේ ළඟ කෙනෙක් ඉන්නවා": "ඔයා තනියම නැති එක ගැන මට ගොඩක් සතුටුයි. ඔයාට දැනෙන දේ එයාට කියන්න, "
            "නැත්නම් මෙතන ලියපු දේ පෙන්නන්න. එයාට පුළුවන් ඔයා එක්ක එකතු වෙලා 1926 හෝ 1333 අමතන්න.\n\n"
            "මා එක්කත් දිගටම කතා කරන්න. වැඩියෙන්ම රිදෙන්නේ මොකක්ද?",
            "මට තුවාලයි / මම අනතුරක": "දැන්ම 1990 අමතන්න. ගිලන් රථය නොමිලේ එනවා. ඔයාට call කරන්න බැරි නම්, ළඟ "
            "ඉන්න කෙනෙකුට කෑගහලා call කරන්න කියන්න.\n\n"
            "ඔයාට හානියක් වෙන්න පුළුවන් දේවල් වලින් ඈත් වෙන්න. වෙන කෙනෙක් ඔයාට හානි කරනවා නම් 119 (පොලිසිය) "
            "අමතන්න.\n\n"
            "මුලින්ම ඒක කරන්න. ඊට පස්සේ ආයෙත් මා එක්ක කතා කරන්න පුළුවන්.",
        },
    },
    Risk.DANGER: {
        "en": {
            "I am safe for now": "I'm glad you are safe at this moment. You don't have to tell me "
            "everything.\n\n"
            "Let's find one person who can help you stay safe. Think of an adult who listens to you, and "
            "tell them today if you can. If you are under 18, you can also call 1929 (Childline).\n\n"
            "Who is one adult you trust?",
            "I am not safe": "Please call 119 (police) now. If you can, go to a place with other people, "
            "like a neighbour's house or a shop, and ask for help. If you are hurt, call 1990 for an "
            "ambulance.\n\n"
            "This is not your fault. Get to a safe place first. You can come back and talk to me after that.",
        },
        "si": {
            "දැනට මම ආරක්ෂිතයි": "දැන් ඔයා ආරක්ෂිතව ඉන්න එක ගැන මට සතුටුයි. හැමදේම මට කියන්න ඕනේ නැහැ.\n\n"
            "ඔයාට උදව් කරන්න පුළුවන් එක කෙනෙක් හොයමු. ඔයාට ඇහුම්කන් දෙන වැඩිහිටියෙක් ගැන හිතලා, පුළුවන් නම් අදම "
            "එයාට කියන්න. ඔයාට අවුරුදු 18ට අඩු නම් 1929 (ළමා උපකාරක සේවය) එකටත් කතා කරන්න පුළුවන්.\n\n"
            "ඔයා විශ්වාස කරන වැඩිහිටියෙක් කවුද?",
            "මම ආරක්ෂිත නැහැ": "දැන්ම 119 (පොලිසිය) අමතන්න. පුළුවන් නම් අල්ලපු ගෙදරක් හෝ කඩයක් වගේ මිනිස්සු ඉන්න "
            "තැනකට ගිහින් උදව් ඉල්ලන්න. ඔයාට තුවාල නම් ගිලන් රථයකට 1990 අමතන්න.\n\n"
            "මේක ඔයාගේ වරදක් නෙවෙයි. මුලින්ම ආරක්ෂිත තැනකට යන්න. ඊට පස්සේ ආයෙත් මා එක්ක කතා කරන්න පුළුවන්.",
        },
    },
}


def _opening(text: str) -> str:
    """The first paragraph: the page sends earlier replies back cut short."""
    return text.partition("\n")[0]


def help_message(risk: Risk, language: str, earlier_replies: Sequence[str]) -> str:
    """What to say now, without repeating what the student was told a moment ago."""
    first = f"{SAFETY_MESSAGES[risk][language]}\n\n{_FIRST_QUESTION[risk][language]}"
    messages = (first, *_AGAIN[risk][language])
    openings = {
        _opening(text)
        for spoken, again in _AGAIN[risk].items()
        for text in (SAFETY_MESSAGES[risk][spoken], *again)
    }
    told = sum(_opening(reply) in openings for reply in earlier_replies)
    return messages[told % len(messages)]


def short_answers(risk: Risk, language: str) -> tuple[str, ...]:
    return tuple(_ANSWERS[risk][language])


def after_short_answer(message: str) -> str | None:
    """What to say to a student who pressed one of the short answers."""
    for by_language in _ANSWERS.values():
        for answers in by_language.values():
            if message in answers:
                return answers[message]
    return None
