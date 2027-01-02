"""Common Chemistry misconceptions the finder can name, about three per unit.

DRAFT until a Chemistry teacher checks it. Drawn from well-known misconceptions in
Chemistry education research and the NIE resource books; each is linked to a concept in
app/services/rag/concept_catalog.py.

mistake finishes the sentence "It looks like you may have ...", so the student sees a
gentle note, never a verdict. tip is what the next hint should focus on.
"""

from typing import NamedTuple


class Misconception(NamedTuple):
    misconception_id: str
    concept_id: str
    mistake: str
    tip: str


MISCONCEPTIONS = [
    # Unit 1
    Misconception(
        "MC-U01-01",
        "U01-ISOTOPES",
        "thought isotopes of an element have different numbers of protons",
        "Isotopes have the same number of protons and electrons; only the number of neutrons, "
        "and so the mass number, is different.",
    ),
    Misconception(
        "MC-U01-02",
        "U01-ELECTRON-CONFIG",
        "removed 3d electrons before 4s electrons when forming a transition metal ion",
        "4s fills before 3d, but when a transition metal forms an ion the 4s electrons are lost first.",
    ),
    Misconception(
        "MC-U01-03",
        "U01-PERIODIC-TRENDS",
        "thought atoms get bigger across a period",
        "Across a period the nuclear charge rises while shielding stays about the same, so atoms get "
        "smaller and ionization energy generally rises.",
    ),
    # Unit 2
    Misconception(
        "MC-U02-01",
        "U02-LEWIS-STRUCTURE",
        "left out lone pairs when counting valence electrons",
        "Count every valence electron, including lone pairs, and check that each atom has a full shell.",
    ),
    Misconception(
        "MC-U02-02",
        "U02-VSEPR",
        "worked out the shape from the bonding pairs only, ignoring lone pairs",
        "Lone pairs take up space and repel more than bonding pairs. Use all electron pairs for the "
        "arrangement, then name the shape from the positions of the atoms.",
    ),
    Misconception(
        "MC-U02-03",
        "U02-INTERMOLECULAR-FORCES",
        "thought boiling a molecular substance breaks the covalent bonds inside the molecules",
        "Boiling a simple molecular substance only overcomes the forces between molecules; the "
        "covalent bonds inside each molecule stay intact.",
    ),
    # Unit 3
    Misconception(
        "MC-U03-01",
        "U03-MOLAR-MASS",
        "used a mass in grams as if it were an amount in moles",
        "Change a mass into moles first with n = m / M before using it in any ratio or equation.",
    ),
    Misconception(
        "MC-U03-02",
        "U03-MOLE",
        "skipped the mole ratio from the balanced equation",
        "Balance the equation, then use the ratio of moles between the two substances before "
        "changing back to mass or volume.",
    ),
    Misconception(
        "MC-U03-03",
        "U03-MOLARITY",
        "used a volume in cm3 where dm3 was needed",
        "Concentration is in mol dm-3, so change cm3 to dm3 (divide by 1000) before using c = n / V.",
    ),
    Misconception(
        "MC-U03-04",
        "U03-OXIDATION-NUMBERS",
        "forgot that oxidation numbers must add up to the overall charge",
        "In a neutral compound the oxidation numbers add up to zero, and in an ion to the ion's "
        "charge. Set up that sum to find the unknown one.",
    ),
    Misconception(
        "MC-U03-05",
        "U03-PERCENTAGE-COMPOSITION",
        "used numbers of atoms instead of their masses for a percentage by mass",
        "Percentage by mass uses the mass of each element (number of atoms x relative atomic mass) "
        "divided by the molar mass of the compound.",
    ),
    # Unit 4
    Misconception(
        "MC-U04-01",
        "U04-IDEAL-GAS",
        "used a temperature in degrees Celsius in a gas law",
        "Gas laws need kelvin: T(K) = temperature in degrees Celsius + 273.",
    ),
    Misconception(
        "MC-U04-02",
        "U04-IDEAL-GAS",
        "mixed units of pressure and volume with the gas constant",
        "With R = 8.314 J K-1 mol-1, use pressure in Pa and volume in m3.",
    ),
    Misconception(
        "MC-U04-03",
        "U04-PARTIAL-PRESSURE",
        "worked out a partial pressure from the mass of gas instead of its mole fraction",
        "Partial pressure = mole fraction x total pressure; it depends on the number of moles, "
        "not on the mass of the gas.",
    ),
    # Unit 5
    Misconception(
        "MC-U05-01",
        "U05-ENTHALPY",
        "given an exothermic change a positive enthalpy change",
        "An exothermic change gives out heat, so its enthalpy change is negative; an endothermic "
        "change has a positive one.",
    ),
    Misconception(
        "MC-U05-02",
        "U05-HESS-LAW",
        "kept the same enthalpy change after reversing or scaling an equation",
        "Reversing an equation changes the sign of its enthalpy change; multiplying the equation "
        "multiplies the enthalpy change by the same number.",
    ),
    Misconception(
        "MC-U05-03",
        "U05-ENTHALPY",
        "thought breaking bonds releases energy",
        "Breaking bonds always takes in energy; energy is released when new bonds form.",
    ),
    # Unit 6
    Misconception(
        "MC-U06-01",
        "U06-S-BLOCK",
        "thought reactivity falls down group 1 or group 2",
        "Down groups 1 and 2 the atoms get larger and lose their outer electrons more easily, so "
        "reactivity increases.",
    ),
    Misconception(
        "MC-U06-02",
        "U06-D-BLOCK",
        "treated every d block element as a transition element",
        "A transition element forms at least one stable ion with a partly filled d subshell; "
        "scandium and zinc do not.",
    ),
    Misconception(
        "MC-U06-03",
        "U06-COORDINATION-COMPOUNDS",
        "taken the charge of a complex ion to be the oxidation state of the metal",
        "The charge of a complex ion is the oxidation state of the metal plus the charges of all "
        "its ligands.",
    ),
    # Unit 7
    Misconception(
        "MC-U07-01",
        "U07-ISOMERISM",
        "counted the same molecule drawn in a different way as a new isomer",
        "Bending or rotating a chain on paper does not make a new compound. Compare the longest "
        "chain and where the groups are attached.",
    ),
    Misconception(
        "MC-U07-02",
        "U07-IUPAC-NAMING",
        "named a compound without using the longest carbon chain or the lowest numbers",
        "Find the longest chain that contains the main functional group, then number it so the "
        "groups get the lowest possible numbers.",
    ),
    Misconception(
        "MC-U07-03",
        "U07-FUNCTIONAL-GROUPS",
        "treated the -OH group of an alcohol as a hydroxide ion",
        "The -OH in an alcohol is joined by a covalent bond; alcohols do not release OH- ions and "
        "are not bases.",
    ),
    # Unit 8
    Misconception(
        "MC-U08-01",
        "U08-HYDROCARBON-REACTIONS",
        "added HX to an alkene the wrong way round (against Markovnikov's rule)",
        "When HX adds to an unsymmetrical alkene, H joins the carbon that already has more "
        "hydrogens, giving the more stable carbocation.",
    ),
    Misconception(
        "MC-U08-02",
        "U08-BENZENE",
        "expected benzene to react by addition like an alkene",
        "Benzene's delocalised ring is very stable, so it usually reacts by substitution and keeps the ring.",
    ),
    Misconception(
        "MC-U08-03",
        "U08-REACTION-MECHANISMS",
        "mixed up nucleophiles and electrophiles",
        "A nucleophile gives an electron pair to an electron-poor atom; an electrophile accepts an "
        "electron pair.",
    ),
    # Unit 9
    Misconception(
        "MC-U09-01",
        "U09-ALCOHOLS-PHENOLS",
        "expected a tertiary alcohol to be oxidised easily",
        "Primary and secondary alcohols are oxidised by acidified dichromate; tertiary alcohols "
        "have no H on the C-OH carbon and resist it.",
    ),
    Misconception(
        "MC-U09-02",
        "U09-CARBONYL-COMPOUNDS",
        "expected a ketone to give a positive Tollens' or Fehling's test",
        "Tollens' and Fehling's tests need an aldehyde, which can be oxidised; ketones give no change.",
    ),
    Misconception(
        "MC-U09-03",
        "U09-CARBOXYLIC-ACIDS",
        "treated a carboxylic acid as a strong acid",
        "Carboxylic acids are weak acids that ionise only partly, though they are stronger than "
        "phenol and alcohols.",
    ),
    # Unit 10
    Misconception(
        "MC-U10-01",
        "U10-BASICITY",
        "thought aniline is a stronger base than ammonia or alkyl amines",
        "In aniline the nitrogen lone pair spreads into the benzene ring, so it is less available; "
        "aniline is the weaker base.",
    ),
    Misconception(
        "MC-U10-02",
        "U10-AMINES",
        "mixed up amines and amides",
        "An amine has N joined only to C or H atoms; an amide has N joined to a C=O group and is "
        "hardly basic.",
    ),
    Misconception(
        "MC-U10-03",
        "U10-DIAZONIUM",
        "treated a diazonium salt as stable at room temperature",
        "Benzenediazonium salts are made and used below about 5 degrees Celsius because they "
        "break down when warmer.",
    ),
    # Unit 11
    Misconception(
        "MC-U11-01",
        "U11-RATE-LAW",
        "taken the order of reaction from the coefficients in the balanced equation",
        "Orders come from experiments (the rate law), not from the numbers in the overall equation.",
    ),
    Misconception(
        "MC-U11-02",
        "U11-COLLISION-THEORY",
        "thought a catalyst gives the molecules more energy",
        "A catalyst gives a different path with a lower activation energy; it does not change the "
        "energy of the molecules or the enthalpy change.",
    ),
    Misconception(
        "MC-U11-03",
        "U11-REACTION-RATE",
        "assumed the rate stays the same all through the reaction",
        "As reactants are used up their concentration falls, so the rate usually slows down with time.",
    ),
    # Unit 12
    Misconception(
        "MC-U12-01",
        "U12-EQUILIBRIUM-CONSTANT",
        "thought the equilibrium constant changes with concentration or pressure",
        "Only temperature changes the value of K; changing concentration or pressure moves the "
        "position of equilibrium instead.",
    ),
    Misconception(
        "MC-U12-02",
        "U12-EQUILIBRIUM-CONSTANT",
        "put solids or pure liquids into the equilibrium expression",
        "Leave pure solids and pure liquids out of Kc; their concentrations do not change.",
    ),
    Misconception(
        "MC-U12-03",
        "U12-LE-CHATELIER",
        "thought a catalyst moves the position of equilibrium",
        "A catalyst speeds up the forward and backward reactions equally, so equilibrium is "
        "reached sooner but its position does not change.",
    ),
    Misconception(
        "MC-U12-04",
        "U12-ACIDS-BASES",
        "mixed up a strong acid and a concentrated acid",
        "Strong or weak is about how fully the acid ionises; concentrated or dilute is about how "
        "much acid is in the solution.",
    ),
    Misconception(
        "MC-U12-05",
        "U12-BUFFERS",
        "thought a buffer keeps the pH exactly constant",
        "A buffer resists a change in pH when small amounts of acid or base are added; the pH still "
        "changes a little.",
    ),
    # Unit 13
    Misconception(
        "MC-U13-01",
        "U13-CELLS",
        "thought the anode is always the positive electrode",
        "Oxidation always happens at the anode. In a galvanic cell the anode is negative; in "
        "electrolysis it is positive.",
    ),
    Misconception(
        "MC-U13-02",
        "U13-ELECTRODE-POTENTIAL",
        "multiplied a standard electrode potential when multiplying a half-equation",
        "Electrode potentials do not change when a half-equation is multiplied; only reverse the "
        "sign when you reverse the reaction.",
    ),
    Misconception(
        "MC-U13-03",
        "U13-ELECTROLYSIS",
        "left out the number of electrons each ion needs in a Faraday calculation",
        "Moles of product = charge / (number of electrons per ion x F). Cu2+ needs 2 electrons, Ag+ needs 1.",
    ),
    # Unit 14
    Misconception(
        "MC-U14-01",
        "U14-INDUSTRIAL-PRINCIPLES",
        "assumed industry always uses the conditions that give the highest yield",
        "Industrial conditions balance yield, rate and cost, for example a moderate temperature "
        "with a catalyst.",
    ),
    Misconception(
        "MC-U14-02",
        "U14-ENVIRONMENTAL-POLLUTION",
        "mixed up ozone layer depletion and the greenhouse effect",
        "Ozone depletion (mainly by CFCs) lets in more UV light; the greenhouse effect (mainly CO2 "
        "and CH4) traps heat. They are different problems.",
    ),
    Misconception(
        "MC-U14-03",
        "U14-POLYMERS",
        "mixed up addition and condensation polymerisation",
        "Addition polymers form from C=C monomers with no other product; condensation polymers "
        "join with the loss of a small molecule such as water.",
    ),
]
