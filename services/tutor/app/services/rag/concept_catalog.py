"""The prerequisite concept graph for all 14 units, loaded by scripts/seed_concepts.py.

Concept ids for Units 1, 2, 3 and 6 match the topic_id of verified_questions. The other
units follow the competency levels of the NIE 2017 syllabus. This is a DRAFT until a
Chemistry teacher checks it: names and edges are a starting point, not a validated map.

A student's question is matched (by embedding) against each concept's name, and against
its name with keywords: the words a student or the book would use for it. Names are stored
in the database and shown to students; keywords are read from here, so they can be
improved without re-seeding.
"""

from typing import NamedTuple


class CatalogConcept(NamedTuple):
    concept_id: str
    name: str
    unit: str
    keywords: str = ""


CONCEPTS = [
    # Unit 1: Atomic structure
    CatalogConcept(
        "U01-ATOMIC-STRUCTURE",
        "Atomic structure basics",
        "1",
        "protons, neutrons, electrons, Rutherford and Bohr models, atomic number",
    ),
    CatalogConcept(
        "U01-ISOTOPES", "Isotopes and mass number", "1", "isotopes, relative atomic mass, mass spectrometer"
    ),
    CatalogConcept(
        "U01-ELECTRON-CONFIG",
        "Electron configuration",
        "1",
        "orbitals, Aufbau principle, Hund's rule, Pauli principle, s p d subshells",
    ),
    CatalogConcept(
        "U01-PERIODIC-TRENDS",
        "Periodic trends: atomic radius and ionization energy",
        "1",
        "periodic table trends, electron affinity, electronegativity across a period",
    ),
    # Unit 2: Structure and bonding
    CatalogConcept(
        "U02-ELECTRONEGATIVITY",
        "Electronegativity",
        "2",
        "bond polarity, polar covalent bonds, dipole moment",
    ),
    CatalogConcept(
        "U02-LEWIS-STRUCTURE",
        "Lewis dot structures",
        "2",
        "dot and cross diagrams, lone pairs, dative bonds, resonance structures",
    ),
    CatalogConcept(
        "U02-VSEPR",
        "Shapes of molecules and VSEPR theory",
        "2",
        "molecular geometry, bond angles, linear, trigonal planar, tetrahedral",
    ),
    CatalogConcept(
        "U02-HYBRIDISATION",
        "Hybridisation of atomic orbitals",
        "2",
        "sp, sp2, sp3 hybrid orbitals, sigma and pi bonds",
    ),
    CatalogConcept(
        "U02-INTERMOLECULAR-FORCES",
        "Intermolecular forces and hydrogen bonding",
        "2",
        "van der Waals forces, dipole-dipole forces, London dispersion forces",
    ),
    # Unit 3: Chemical calculations
    CatalogConcept(
        "U03-MOLE", "The mole concept", "3", "amount of substance, Avogadro constant, number of particles"
    ),
    CatalogConcept(
        "U03-MOLAR-MASS", "Molar mass", "3", "grams per mole, relative molecular mass, mass to moles"
    ),
    CatalogConcept(
        "U03-MOLARITY",
        "Molarity",
        "3",
        "concentration of a solution, mol dm-3, dilution, titration calculations",
    ),
    CatalogConcept(
        "U03-PERCENTAGE-COMPOSITION",
        "Percentage composition",
        "3",
        "percentage by mass, empirical formula, molecular formula",
    ),
    CatalogConcept(
        "U03-OXIDATION-NUMBERS",
        "Oxidation numbers",
        "3",
        "oxidation states, redox reactions, balancing redox equations",
    ),
    # Unit 4: Gaseous state of matter
    CatalogConcept(
        "U04-IDEAL-GAS",
        "Ideal gas equation",
        "4",
        "PV = nRT, Boyle's law, Charles' law, molar volume of a gas",
    ),
    CatalogConcept(
        "U04-KINETIC-THEORY",
        "Kinetic molecular theory of gases",
        "4",
        "speed of gas molecules, root mean square speed, Maxwell-Boltzmann distribution",
    ),
    CatalogConcept(
        "U04-PARTIAL-PRESSURE",
        "Dalton's law of partial pressures",
        "4",
        "mole fraction, total pressure of a gas mixture",
    ),
    CatalogConcept(
        "U04-REAL-GASES",
        "Real gases and deviation from ideal behaviour",
        "4",
        "van der Waals equation, compressibility factor, critical temperature",
    ),
    # Unit 5: Energetics
    CatalogConcept(
        "U05-ENTHALPY",
        "Enthalpy changes of reactions",
        "5",
        "exothermic and endothermic reactions, enthalpy of formation, combustion, neutralisation",
    ),
    CatalogConcept(
        "U05-HESS-LAW",
        "Hess's law and energy cycles",
        "5",
        "thermochemical cycles, calculating enthalpy change from other reactions",
    ),
    CatalogConcept(
        "U05-BORN-HABER",
        "Born-Haber cycle and lattice enthalpy",
        "5",
        "ionic compounds, lattice energy, electron affinity, atomisation",
    ),
    CatalogConcept(
        "U05-SPONTANEITY",
        "Entropy, Gibbs energy and spontaneity",
        "5",
        "entropy change, Gibbs free energy, feasibility of a reaction",
    ),
    # Unit 6: s, p and d block elements
    CatalogConcept(
        "U06-S-BLOCK",
        "Properties of s block elements",
        "6",
        "alkali metals, alkaline earth metals, group 1 and group 2, sodium, magnesium, calcium",
    ),
    CatalogConcept(
        "U06-P-BLOCK",
        "Properties of p block elements and their compounds",
        "6",
        "groups 13 to 17, aluminium, carbon, nitrogen, oxygen, sulfur, halogens, noble gases",
    ),
    CatalogConcept(
        "U06-D-BLOCK",
        "Properties of d block elements",
        "6",
        "transition metals, variable oxidation states, coloured ions, chromium, manganese, iron, copper",
    ),
    CatalogConcept(
        "U06-FLAME-TEST",
        "Flame test for cation identification",
        "6",
        "flame colours of metal ions, identifying cations",
    ),
    CatalogConcept(
        "U06-OXOACIDS-NITROGEN", "Oxoacids of nitrogen", "6", "nitric acid, nitrous acid, HNO3, HNO2"
    ),
    CatalogConcept(
        "U06-COORDINATION-COMPOUNDS",
        "Coordination compounds of transition metals",
        "6",
        "complex ions, ligands, coordination number, naming complex ions",
    ),
    # Unit 7: Basic concepts of organic chemistry
    CatalogConcept(
        "U07-FUNCTIONAL-GROUPS",
        "Functional groups of organic compounds",
        "7",
        "homologous series, organic compound classes",
    ),
    CatalogConcept(
        "U07-IUPAC-NAMING",
        "IUPAC naming of organic compounds",
        "7",
        "naming organic compounds, nomenclature of alkanes, alkenes, alcohols",
    ),
    CatalogConcept(
        "U07-ISOMERISM",
        "Isomerism in organic compounds",
        "7",
        "structural isomers, stereoisomers, geometric cis-trans isomers, optical isomers",
    ),
    # Unit 8: Hydrocarbons and halohydrocarbons
    CatalogConcept(
        "U08-HYDROCARBON-REACTIONS",
        "Reactions of alkanes, alkenes and alkynes",
        "8",
        "addition reactions of alkenes, combustion, Markovnikov's rule, hydrogenation",
    ),
    CatalogConcept(
        "U08-REACTION-MECHANISMS",
        "Electrophiles, nucleophiles and reaction mechanisms",
        "8",
        "nucleophilic substitution, electrophilic addition, carbocations, free radicals",
    ),
    CatalogConcept(
        "U08-BENZENE",
        "Structure and reactions of benzene",
        "8",
        "aromatic compounds, electrophilic substitution, nitration, directing groups",
    ),
    CatalogConcept(
        "U08-ALKYL-HALIDES",
        "Reactions of alkyl halides",
        "8",
        "haloalkanes, halohydrocarbons, Grignard reagent, elimination reactions",
    ),
    # Unit 9: Oxygen containing organic compounds
    CatalogConcept(
        "U09-ALCOHOLS-PHENOLS",
        "Alcohols and phenols",
        "9",
        "primary secondary tertiary alcohols, oxidation of alcohols, acidity of phenol",
    ),
    CatalogConcept(
        "U09-CARBONYL-COMPOUNDS",
        "Aldehydes and ketones",
        "9",
        "carbonyl group, nucleophilic addition, 2,4-DNP, Tollens' reagent, Fehling's solution",
    ),
    CatalogConcept(
        "U09-CARBOXYLIC-ACIDS",
        "Carboxylic acids and their derivatives",
        "9",
        "esters, acid chlorides, amides, esterification, acidity of carboxylic acids",
    ),
    # Unit 10: Nitrogen containing organic compounds
    CatalogConcept(
        "U10-AMINES",
        "Amines and aniline",
        "10",
        "primary secondary tertiary amines, preparation and reactions of amines",
    ),
    CatalogConcept(
        "U10-BASICITY",
        "Basicity of amines compared with other compounds",
        "10",
        "why aniline is a weaker base than ammonia, comparing basic strength, lone pair availability",
    ),
    CatalogConcept(
        "U10-DIAZONIUM",
        "Diazonium salts and their reactions",
        "10",
        "nitrous acid with aniline, coupling reactions, azo dyes",
    ),
    # Unit 11: Chemical kinetics
    CatalogConcept(
        "U11-REACTION-RATE",
        "Rate of a chemical reaction",
        "11",
        "speed of a reaction, factors affecting rate, concentration, temperature, catalysts",
    ),
    CatalogConcept(
        "U11-RATE-LAW",
        "Rate law and order of reaction",
        "11",
        "order of reaction, rate constant, half-life, rate equation",
    ),
    CatalogConcept(
        "U11-COLLISION-THEORY",
        "Collision theory and activation energy",
        "11",
        "energy barrier, Arrhenius equation, effect of temperature on rate",
    ),
    CatalogConcept(
        "U11-REACTION-MECHANISM",
        "Reaction mechanism and rate determining step",
        "11",
        "elementary steps, molecularity, slowest step",
    ),
    # Unit 12: Chemical equilibrium
    CatalogConcept(
        "U12-EQUILIBRIUM-CONSTANT",
        "Equilibrium constants Kc and Kp",
        "12",
        "dynamic equilibrium, reaction quotient, calculating Kc and Kp",
    ),
    CatalogConcept(
        "U12-LE-CHATELIER",
        "Le Chatelier's principle",
        "12",
        "effect of pressure, temperature and concentration on equilibrium position",
    ),
    CatalogConcept(
        "U12-ACIDS-BASES",
        "Acids, bases and pH",
        "12",
        "strong and weak acids, Ka, Kb, Kw, pH calculation, hydrolysis of salts",
    ),
    CatalogConcept(
        "U12-BUFFERS",
        "Buffer solutions",
        "12",
        "acidic buffer, basic buffer, Henderson equation, indicators, titration curves",
    ),
    CatalogConcept(
        "U12-SOLUBILITY-PRODUCT",
        "Solubility product",
        "12",
        "Ksp, precipitation, common ion effect, solubility of salts",
    ),
    CatalogConcept(
        "U12-PHASE-EQUILIBRIA",
        "Vapour pressure and phase equilibria",
        "12",
        "Raoult's law, boiling point, phase diagrams, ideal solutions",
    ),
    CatalogConcept(
        "U12-DISTRIBUTION",
        "Distribution between two immiscible liquids",
        "12",
        "partition coefficient, solvent extraction",
    ),
    # Unit 13: Electrochemistry
    CatalogConcept(
        "U13-CONDUCTIVITY",
        "Conductivity of electrolyte solutions",
        "13",
        "molar conductivity, strong and weak electrolytes, conductance",
    ),
    CatalogConcept(
        "U13-ELECTRODE-POTENTIAL",
        "Electrode potentials",
        "13",
        "standard hydrogen electrode, redox potentials, electrochemical series",
    ),
    CatalogConcept(
        "U13-CELLS",
        "Electrochemical cells and cell emf",
        "13",
        "galvanic cell, Daniell cell, cell potential, anode and cathode, batteries",
    ),
    CatalogConcept(
        "U13-ELECTROLYSIS",
        "Electrolysis and Faraday's laws",
        "13",
        "mass deposited by a current, charge in coulombs, electroplating, electrolytic cells",
    ),
    # Unit 14: Industrial chemistry and environmental pollution
    CatalogConcept(
        "U14-INDUSTRIAL-PRINCIPLES",
        "Principles used in the chemical industry",
        "14",
        "choosing conditions for industrial processes, yield, cost, raw materials",
    ),
    CatalogConcept(
        "U14-INORGANIC-INDUSTRIES",
        "Industrial production of inorganic chemicals",
        "14",
        "manufacture of ammonia by the Haber process, sulfuric acid, sodium hydroxide, nitric acid",
    ),
    CatalogConcept(
        "U14-POLYMERS",
        "Polymers",
        "14",
        "addition and condensation polymerisation, plastics, rubber, polythene, nylon",
    ),
    CatalogConcept(
        "U14-ENVIRONMENTAL-POLLUTION",
        "Environmental pollution of air, water and soil",
        "14",
        "acid rain, greenhouse effect, global warming, ozone layer depletion, water pollution",
    ),
]

# (concept_id, prerequisite_id): concept_id needs prerequisite_id first.
EDGES = [
    ("U01-ISOTOPES", "U01-ATOMIC-STRUCTURE"),
    ("U01-ELECTRON-CONFIG", "U01-ATOMIC-STRUCTURE"),
    ("U01-PERIODIC-TRENDS", "U01-ELECTRON-CONFIG"),
    ("U02-ELECTRONEGATIVITY", "U01-ELECTRON-CONFIG"),
    ("U02-LEWIS-STRUCTURE", "U02-ELECTRONEGATIVITY"),
    ("U02-VSEPR", "U02-LEWIS-STRUCTURE"),
    ("U02-HYBRIDISATION", "U01-ELECTRON-CONFIG"),
    ("U02-HYBRIDISATION", "U02-VSEPR"),
    ("U02-INTERMOLECULAR-FORCES", "U02-ELECTRONEGATIVITY"),
    ("U03-MOLE", "U01-ATOMIC-STRUCTURE"),
    ("U03-MOLAR-MASS", "U03-MOLE"),
    ("U03-MOLARITY", "U03-MOLE"),
    ("U03-PERCENTAGE-COMPOSITION", "U03-MOLAR-MASS"),
    # Which atom "wins" the shared electrons: electron configuration reasoning.
    ("U03-OXIDATION-NUMBERS", "U01-ELECTRON-CONFIG"),
    ("U04-IDEAL-GAS", "U03-MOLE"),
    ("U04-KINETIC-THEORY", "U04-IDEAL-GAS"),
    ("U04-PARTIAL-PRESSURE", "U04-IDEAL-GAS"),
    ("U04-REAL-GASES", "U04-KINETIC-THEORY"),
    ("U04-REAL-GASES", "U02-INTERMOLECULAR-FORCES"),
    ("U05-ENTHALPY", "U03-MOLE"),
    ("U05-HESS-LAW", "U05-ENTHALPY"),
    ("U05-BORN-HABER", "U05-HESS-LAW"),
    ("U05-BORN-HABER", "U01-PERIODIC-TRENDS"),
    ("U05-SPONTANEITY", "U05-ENTHALPY"),
    ("U06-S-BLOCK", "U01-PERIODIC-TRENDS"),
    ("U06-P-BLOCK", "U01-PERIODIC-TRENDS"),
    ("U06-P-BLOCK", "U03-OXIDATION-NUMBERS"),
    ("U06-D-BLOCK", "U01-ELECTRON-CONFIG"),
    ("U06-D-BLOCK", "U03-OXIDATION-NUMBERS"),
    # Flame colours come from electrons dropping between energy levels.
    ("U06-FLAME-TEST", "U01-ELECTRON-CONFIG"),
    ("U06-FLAME-TEST", "U06-S-BLOCK"),
    ("U06-OXOACIDS-NITROGEN", "U03-OXIDATION-NUMBERS"),
    ("U06-OXOACIDS-NITROGEN", "U06-P-BLOCK"),
    ("U06-COORDINATION-COMPOUNDS", "U01-ELECTRON-CONFIG"),
    ("U06-COORDINATION-COMPOUNDS", "U02-LEWIS-STRUCTURE"),
    ("U06-COORDINATION-COMPOUNDS", "U06-D-BLOCK"),
    ("U07-FUNCTIONAL-GROUPS", "U02-LEWIS-STRUCTURE"),
    ("U07-IUPAC-NAMING", "U07-FUNCTIONAL-GROUPS"),
    ("U07-ISOMERISM", "U07-FUNCTIONAL-GROUPS"),
    ("U07-ISOMERISM", "U02-VSEPR"),
    ("U08-HYDROCARBON-REACTIONS", "U07-FUNCTIONAL-GROUPS"),
    ("U08-HYDROCARBON-REACTIONS", "U02-HYBRIDISATION"),
    ("U08-REACTION-MECHANISMS", "U02-ELECTRONEGATIVITY"),
    ("U08-REACTION-MECHANISMS", "U07-FUNCTIONAL-GROUPS"),
    ("U08-BENZENE", "U02-HYBRIDISATION"),
    ("U08-BENZENE", "U08-REACTION-MECHANISMS"),
    ("U08-ALKYL-HALIDES", "U08-REACTION-MECHANISMS"),
    ("U09-ALCOHOLS-PHENOLS", "U08-ALKYL-HALIDES"),
    ("U09-CARBONYL-COMPOUNDS", "U08-REACTION-MECHANISMS"),
    ("U09-CARBOXYLIC-ACIDS", "U09-CARBONYL-COMPOUNDS"),
    ("U10-AMINES", "U08-ALKYL-HALIDES"),
    ("U10-BASICITY", "U10-AMINES"),
    ("U10-BASICITY", "U02-ELECTRONEGATIVITY"),
    ("U10-DIAZONIUM", "U10-AMINES"),
    ("U10-DIAZONIUM", "U08-BENZENE"),
    ("U11-REACTION-RATE", "U03-MOLARITY"),
    ("U11-RATE-LAW", "U11-REACTION-RATE"),
    ("U11-COLLISION-THEORY", "U11-REACTION-RATE"),
    ("U11-COLLISION-THEORY", "U04-KINETIC-THEORY"),
    ("U11-REACTION-MECHANISM", "U11-RATE-LAW"),
    ("U12-EQUILIBRIUM-CONSTANT", "U03-MOLARITY"),
    ("U12-EQUILIBRIUM-CONSTANT", "U04-PARTIAL-PRESSURE"),
    ("U12-LE-CHATELIER", "U12-EQUILIBRIUM-CONSTANT"),
    ("U12-ACIDS-BASES", "U12-EQUILIBRIUM-CONSTANT"),
    ("U12-BUFFERS", "U12-ACIDS-BASES"),
    ("U12-SOLUBILITY-PRODUCT", "U12-EQUILIBRIUM-CONSTANT"),
    ("U12-PHASE-EQUILIBRIA", "U04-PARTIAL-PRESSURE"),
    ("U12-DISTRIBUTION", "U12-EQUILIBRIUM-CONSTANT"),
    ("U13-CONDUCTIVITY", "U03-MOLARITY"),
    ("U13-ELECTRODE-POTENTIAL", "U03-OXIDATION-NUMBERS"),
    ("U13-ELECTRODE-POTENTIAL", "U12-EQUILIBRIUM-CONSTANT"),
    ("U13-CELLS", "U13-ELECTRODE-POTENTIAL"),
    ("U13-ELECTROLYSIS", "U03-OXIDATION-NUMBERS"),
    ("U13-ELECTROLYSIS", "U03-MOLE"),
    ("U14-INDUSTRIAL-PRINCIPLES", "U12-LE-CHATELIER"),
    ("U14-INDUSTRIAL-PRINCIPLES", "U11-REACTION-RATE"),
    ("U14-INORGANIC-INDUSTRIES", "U14-INDUSTRIAL-PRINCIPLES"),
    ("U14-INORGANIC-INDUSTRIES", "U13-ELECTROLYSIS"),
    ("U14-POLYMERS", "U08-HYDROCARBON-REACTIONS"),
    ("U14-ENVIRONMENTAL-POLLUTION", "U06-P-BLOCK"),
]
