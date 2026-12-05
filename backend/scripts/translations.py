"""Bilingual (EN/PL) translation maps for CSV fields that only provide one language."""

CHEAT_NAME_PL: dict[int, str] = {
    1: "250 000 $",
    2: "Nielimitowany Focus",
    3: "Tryb upojenia",
    4: "Zwiększ poziom Heat",
    5: "Zwiększ poziom poszukiwania",
    6: "Pełny pancerz",
    7: "Brak obrażeń od upadku",
    8: "Spadochron",
    9: "Naprawa pojazdu",
    10: "Nieskończone nitro",
    11: "Maksymalna amunicja",
    12: "Nieskończona amunicja",
    13: "Brak przeładowywania",
    14: "Potężne odrzucenie",
    15: "Wybuchowe piłki",
    16: "Siła uderzenia pojazdów",
    17: "Wszystkie bronie wybuchowe",
    18: "Amunicja zapalająca",
    19: "Wybuchowe butelki",
    20: "Wybuchowa strzelba",
    21: "Wyrzutnia Hauners H-AT",
    22: "Zmiana pogody",
    23: "Przesuń czas do przodu",
    24: "Zatrzymaj czas w grze",
    25: "Maibatsu Boomazoom",
    26: "MTL Pumper (Straż pożarna)",
    27: "HVY Bulldozer",
    28: "Progen Emerus",
    29: "Czołg Hauners Rhino",
    30: "Myśliwiec Hauners P-996 Lazer",
    31: "Karetka pogotowia",
    32: "Poduszkowiec Airboat 09",
    33: "Bravado Banshee",
    34: "Rower Tuff BMX",
    35: "Nagasaki Carbon RS",
    36: "'65 Vapid Dominator",
    37: "Dmuchany flaming",
    38: "Taksówka Vapid Stanier G2",
    39: "Samolot Lapwing Mallard",
    40: "Wózek golfowy Brimstone",
    41: "Maibatsu Sanchez",
    42: "Śmigłowiec Nagasaki Sea Sparrow",
    43: "Łódź Speeder 700 GT",
    44: "Truffade Thrax",
    45: "Western Zombie Bobber",
    46: "Filtr: Kataklizm",
    47: "Filtr: Kaseta VHS",
    48: "Filtr: Mroczne lustro",
    49: "Filtr: Domek dla lalek",
    50: "Filtr: Wyblakła chwała",
    51: "Filtr: Złota godzina",
    52: "Filtr: Cukier puder",
    53: "Filtr: Aparat otworkowy",
    54: "Filtr: Neonowa dżungla",
    55: "Filtr: Dawne czasy",
    56: "Filtr: Migrena",
    57: "Filtr: Guma balonowa",
    58: "Filtr: Przyspieszenie",
    59: "Filtr: Rybie oko",
    60: "Filtr: Pikselowy",
    61: "Filtr: Piekielny krajobraz",
}

CHEAT_EFFECT_EN: dict[int, str] = {
    1: "Adds $250,000 to your cash balance.",
    2: "Grants unlimited Special Ability (Focus) gauge.",
    3: "Enables Drunk mode with distorted movement and camera.",
    4: "Raises your Heat level in Leonida.",
    5: "Increases your active Wanted level (+1 star).",
    6: "Refills Body Armor to 100%.",
    7: "Prevents all fall damage from high drops.",
    8: "Equips a Parachute.",
    9: "Fully repairs your current vehicle.",
    10: "Grants unlimited Nitrous boost and fuel.",
    11: "Refills all weapon ammunition to maximum.",
    12: "Grants infinite ammunition (still requires reloading).",
    13: "Grants infinite ammunition with no reloading required.",
    14: "Bullets and melee strikes knock targets back with massive force.",
    15: "Sports balls explode on impact.",
    16: "Vehicle collisions launch struck targets away.",
    17: "Grants all explosive weapons.",
    18: "Bullets ignite targets on hit.",
    19: "Bottles explode when damaged.",
    20: "Equips the Mason & Keen Shortstraw shotgun with explosive shells.",
    21: "Equips the Hauners H-AT launcher.",
    22: "Cycles through weather conditions.",
    23: "Advances the in-game clock forward.",
    24: "Freezes the current time of day.",
    25: "Spawns a Maibatsu Boomazoom.",
    26: "Spawns an MTL Pumper fire truck.",
    27: "Spawns an HVY Bulldozer.",
    28: "Spawns a Progen Emerus supercar.",
    29: "Spawns a Rhino Tank.",
    30: "Spawns a P-996 Lazer fighter jet.",
    31: "Spawns an Ambulance.",
    32: "Spawns an Airboat 09.",
    33: "Spawns a Bravado Banshee.",
    34: "Spawns a Tuff BMX bicycle.",
    35: "Spawns a Nagasaki Carbon RS motorcycle.",
    36: "Spawns a '65 Vapid Dominator.",
    37: "Spawns an Inflatable Flamingo.",
    38: "Spawns a Vapid Stanier G2 Taxi.",
    39: "Spawns a Lapwing Mallard stunt plane.",
    40: "Spawns a Brimstone Golfer golf cart.",
    41: "Spawns a Maibatsu Sanchez dirt bike.",
    42: "Spawns a Nagasaki Sea Sparrow helicopter.",
    43: "Spawns a Speeder 700 GT boat.",
    44: "Spawns a Truffade Thrax hypercar.",
    45: "Spawns a Western Zombie Bobber motorcycle.",
    46: "Blankets the world in thick, hazy smoke.",
    47: "Applies a retro VHS camcorder visual filter.",
    48: "Flips the world upside down with a dark filter.",
    49: "Applies a vibrant filter with a narrow aspect ratio.",
    50: "Applies a vintage color CRT television filter.",
    51: "Applies a warm Golden Hour screen filter.",
    52: "Turns the world stark white with shimmering reflections.",
    53: "Applies a Pinhole camera vignette filter.",
    54: "Adds glowing neon light reflections across the screen.",
    55: "Applies a black-and-white CRT television filter.",
    56: "Applies a blurred, distorted vision filter.",
    57: "Applies a glossy purple-and-yellow color palette.",
    58: "Adds motion blur and fast-moving clouds.",
    59: "Applies a wide-angle Fisheye lens distortion.",
    60: "Renders the game in retro pixel art style.",
    61: "Turns the world red-orange with shimmering heat waves.",
}

CHEAT_UNLOCK_EN: dict[str, str] = {
    "Ukończ główny wątek fabularny": "Complete the main story",
    "Wydaj 2 500 $ na alkohol": "Spend $2,500 on alcohol",
    "Zgub pościg na 3 gwiazdkach 25 razy": "Escape a 3-star wanted level 25 times",
    "Zgub pościg na 3 gwiazdkach 50 razy": "Escape a 3-star wanted level 50 times",
    "Ukończ 100 treningów": "Complete 100 workouts",
    "Przeżyj swobodny spadek z min. 40 stóp 20 razy": (
        "Survive a free fall from at least 40 ft 20 times"
    ),
    "Wykonaj 50 skoków spadochronowych/base jumpów z min. 300 stóp": (
        "Complete 50 parachute or base jumps from at least 300 ft"
    ),
    "Wygraj 10 wyścigów (Gellhorn, Thrillbilly, Boone)": (
        "Win 10 races (Gellhorn, Thrillbilly, Boone)"
    ),
    "Ukończ 50 skoków kaskaderskich": "Complete 50 stunt jumps",
    "Zdobądź 25 brązowych medali na strzelnicy": "Earn 25 bronze medals at the shooting range",
    "Zdobądź 25 srebrnych medali na strzelnicy": "Earn 25 silver medals at the shooting range",
    "Zdobądź 25 złotych medali na strzelnicy": "Earn 25 gold medals at the shooting range",
    "Traf 20 przeciwników obrażeniami od eksplozji": "Hit 20 enemies with explosive damage",
    "Zabij 25 przeciwników pojazdem": "Kill 25 enemies using a vehicle",
    "Rzuć 100 granatów": "Throw 100 grenades",
    "Podpal 100 przeciwników ogniem": "Set 100 enemies on fire",
    "Rzuć 100 koktajli Mołotowa": "Throw 100 Molotov cocktails",
    "Traf 100 przeciwników obrażeniami od eksplozji": "Hit 100 enemies with explosive damage",
    "Zniszcz 100 pojazdów": "Destroy 100 vehicles",
    "Ukończ główny wątek fabularny lub odkryj całą mapę": (
        "Complete the main story or reveal the entire map"
    ),
    "Znajdź 10 kolekcjonerskich zegarków": "Find 10 collectible watches",
    "Znajdź 20 kolekcjonerskich zegarków": "Find 20 collectible watches",
    "Ukończ 5 wyzwań zakupowych": "Complete 5 shopping challenges",
    "Odkryj MTL Pumper w menu Postęp": "Discover the MTL Pumper in the Progress menu",
    "Odkryj HVY Bulldozer w menu Postęp": "Discover the HVY Bulldozer in the Progress menu",
    "Ukończ wszystkie wyzwania pojazdów": "Complete all vehicle challenges",
    "Ukończ wszystkie wyzwania przetrwania": "Complete all survival challenges",
    "Ukończ wszystkie wyzwania w grze": "Complete all challenges in the game",
    "Odkryj Interstate Ambulance w menu Postęp": (
        "Discover the Interstate Ambulance in the Progress menu"
    ),
    "Ukończ 5 wyzwań przetrwania": "Complete 5 survival challenges",
    "Ukończ wszystkie wyzwania bojowe": "Complete all combat challenges",
    "Ukończ 5 wyzwań fitness": "Complete 5 fitness challenges",
    "Ukończ wszystkie wyzwania eksploracyjne": "Complete all exploration challenges",
    "Ukończ wszystkie wyzwania fitness": "Complete all fitness challenges",
    "Zniszcz 50 kokainowych flamingów": "Destroy 50 Cocaine Flamingos",
    "Ukończ 5 wyzwań sportowych": "Complete 5 sports challenges",
    "Ukończ 5 wyzwań pojazdów": "Complete 5 vehicle challenges",
    "Ukończ wszystkie wyzwania sportowe": "Complete all sports challenges",
    "Ukończ 5 wyzwań kryminalnych": "Complete 5 crime challenges",
    "Ukończ 5 wyzwań eksploracyjnych": "Complete 5 exploration challenges",
    "Ukończ 5 wyzwań bojowych": "Complete 5 combat challenges",
    "Ukończ wszystkie wyzwania zakupowe": "Complete all shopping challenges",
    "Ukończ wszystkie wyzwania kryminalne": "Complete all crime challenges",
    "Odkryj pojazd Martha's Vamos w menu Postęp": ("Discover Martha's Vamos in the Progress menu"),
    "Wykonaj 50 czynności wspólnie z partnerem": (
        "Complete 50 activities together with your partner"
    ),
    "Zarób 500 000 $ na sprzedaży pojazdów": "Earn $500,000 from selling vehicles",
    "Spędź 8 godzin wspólnie z partnerem": "Spend 8 hours together with your partner",
    "Obrabuj 50 sklepów wspólnie z partnerem": "Rob 50 stores together with your partner",
    "Spędź 4 godz. trzymając się za rękę z partnerem": (
        "Spend 4 hours holding hands with your partner"
    ),
    "Zeskanuj wszystkie kosmiczne szczątki za pomocą WAiNK": ("Scan all space debris using WAiNK"),
    "Ukończ 25 operacji gangów z partnerem": "Complete 25 gang operations with your partner",
    "Odkryj wszystkie 16 pojazdów Girlypop": "Discover all 16 Girlypop vehicles",
    "Odkryj pojazd Ridgway": "Discover the Ridgway vehicle",
    "Przeżyj 6 minut na 6 gwiazdkach poszukiwań": "Survive 6 minutes at a 6-star wanted level",
    "Zbierz wszystkie 24 karty Vice City Flamingos": "Collect all 24 Vice City Flamingos cards",
    "Ukończ 50 medytacji": "Complete 50 meditation sessions",
    "Złów 100 ryb": "Catch 100 fish",
    "Zarób 250 000 $ na sprzedaży przedmiotów kolekcjonerskich": (
        "Earn $250,000 selling collectibles"
    ),
    "Ukradnij 100 pojazdów policyjnych": "Steal 100 police vehicles",
}

TROPHY_NOTES_EN: dict[int, str] = {
    1: "Earn all other 54 trophies.",
    2: "Reach 100% game completion in the Progress menu.",
    3: "Complete the final story mission (Chapter 5).",
    4: "Complete stunts (130 jumps, 202 bridges, 40 knife flights, 25 base jumps).",
    5: "Earn gold medals at Griffin and Rodgers Ranch shooting ranges.",
    6: "Complete 8 Strangers & Freaks questlines across Leonida.",
    7: "Complete full sets of collectible trading cards.",
    8: (
        "Scan 100 locations (Landmarks, Curiosities, and Sculptures) using the WAiNK app on "
        "your phone."
    ),
    9: (
        "Rob the 8 large bank vaults in Vice City (available after mission 'That's Where The "
        "Money Is...' in Ch. 4) and escape the police — counts toward the 22 total banks "
        "alongside 14 small branches (available after mission 'Credit Check' in Ch. 3)."
    ),
    10: "Try each of the 9 activity types at least once.",
    11: "Complete Top Fun drone time trials across 14 locations.",
    12: "Win unique races on different tracks.",
    13: "Defeat Cal in the fishing challenge.",
    14: "100% requires 3 apartment TV games plus 1 Bang For Your Buck arcade cabinet.",
    15: "Meditate at meditation spots (complete the balcony meditation in Ch. 1!).",
    16: "Complete built-in challenges in the Progress menu.",
    17: "Escape a 4-star wanted level together with your partner.",
    18: (
        "Rob 3 stores in a row with your partner without losing wanted level "
        "(50 or 100 stores required for 100%)."
    ),
    19: (
        "Scan 200 of 277 base model vehicles with the WAiNK app (100 for trophy; 280 standout "
        "vehicles do not count)."
    ),
    20: "Eliminate 5 enemies during a single Combat Focus activation.",
    21: "Rob a jewelry store without being detected.",
    22: "Rob an armored security van and escape.",
    23: "Reveal 100% of the Leonida map.",
    24: (
        "Clear at least 1 operation from each of the 9 gangs "
        "(all 39 gang operations required for 100%)."
    ),
    25: "Launder marked bills with contacts (e.g., Yasmani in Little Cuba).",
    26: "Spend a total of $100,000 in stores.",
    27: "Purchase all 8 garage properties (available from Chapter 2).",
    28: "Register 10 vehicles in the Scooter Bros app.",
    29: "Complete the mission 'Gone Fishing' (Chapter 1).",
    30: "Complete Chapter 1.",
    31: "Complete Chapter 2.",
    32: "Complete Chapter 3.",
    33: "Complete Chapter 4.",
    34: "Complete the mission 'Breakfast Run' (Chapter 2).",
    35: "Complete 'The Cartel Heist' (Chapter 3).",
    36: "Complete the mission 'Child's Play' (Chapter 4).",
    37: "Complete the mission 'Headliners' (Chapter 4).",
    38: "Complete the mission 'VCIA Takedown' (Chapter 4).",
    39: "Complete the mission 'Operation Savage Glory' (Chapter 5).",
    40: "Complete Andy's final quest (Lucia only, from Ch. 3).",
    41: "Complete Kenton's final quest (returns in Ch. 3).",
    42: "Complete Billy's final quest (from Ch. 2).",
    43: "Complete Randy's final quest (from Ch. 3).",
    44: "Complete Tyrone's final quest (Jason only, from Ch. 3).",
    45: "Hunt the unique target animal for Bret Vogel (Jason only, from Ch. 2).",
    46: "Perform an unscheduled takeoff from VCIA airport (steal a plane from a hangar/base).",
    47: "Enter a Rhino tank inside Mile Zero Air Station.",
    48: "Drink a cocktail overlooking Ocean Beach in Vice Beach.",
    49: "Drive out of a car dealership through the showroom window.",
    50: "Steal 3 valuables from Kingpin Bowling (Port Gellhorn) and escape the police.",
    51: "Max out Strength for both protagonists (train at the gym with your partner).",
    52: "Make 500 actions/choices affecting your Criminal Profile.",
    53: "Unlocks upon completing the story or replaying the key moment.",
    54: "Trigger the UFO encounter in Kelly County (1:00–3:00 AM, solo).",
    55: "Knock down a target with a melee drive-by strike from a moving vehicle.",
    56: "All 91 mandatory story missions across 5 chapters.",
    57: "Side quests and optional tasks from the map and phone.",
    58: (
        "Rob all 22 banks: 14 small branches (available after mission 'Credit Check', Ch. 3; "
        "Cash Drawer + Safe) and 8 large vaults (available after mission 'That's Where The "
        "Money Is...', Ch. 4; Vault + Cash Drawer + Safe)."
    ),
    59: "Available after mission 'Credit Check' (Ch. 3).",
    60: "Total value of narcotics fenced.",
    61: "Total value of jewelry fenced.",
    62: "Sell stolen vehicles via Moses, Pay 'n' Spray, or Randy's Wish List.",
    63: "Collect 30 of 34 publications: 27 magazines/comics + 7 Book Swaps.",
    64: "Shoot 100 out of 125 pink Cocaine Flamingo figurines (shooting 50 unlocks a cheat).",
    65: "Unlock both special in-game music playlists.",
    66: "Discover 70 of 79 styles: magazine tattoos (scanned with WAiNK) + luxury watches.",
    67: "Tracked separately from standard street races.",
    68: "Defeat 5 different opponents in pool.",
    69: "Dino Golf Challenge, Frontier Adventure Golf, King Gator Adventure Golf.",
    70: "Sink shots into 90 of 100 distinct basketball hoops across the map.",
    71: "Acquire 50 of 66 standard issue weapons: 53 firearms, 9 melee weapons, and 4 explosives.",
    72: (
        "Study 100 of 255 animal species across 7 animal groups with binoculars (dog and cat "
        "breeds count separately)."
    ),
}

TROPHY_NOTES_PL: dict[int, str] = {
    8: "Zeskanuj 100 lokacji (zabytki, rzeźby, ciekawostki) aplikacją WAiNK w telefonie.",
    9: (
        "Obrabuj 8 dużych skarbców bankowych w Vice City (dostępne po zadaniu „Tam gdzie są "
        "pieniądze…” w Rozdz. 4) i ucieknij policji — stanowią część puli 22 banków razem z 14 "
        "małymi oddziałami (dostępne po misji „Zdolności kredytowe” w Rozdz. 3)."
    ),
    19: (
        "Zeskanuj aplikacją WAiNK 200 z 277 podstawowych modeli pojazdów (100 do trofeum; "
        "280 aut specjalnych się nie liczy)."
    ),
    29: "Ukończ misję „Łowienie okazji” (Rozdział 1).",
    34: "Ukończ misję „Wypad na śniadanie” (Rozdział 2).",
    35: "Ukończ napad „Skok na kartel” (Rozdział 3).",
    36: "Ukończ misję „Dziecinna igraszka” (Rozdział 4).",
    37: "Ukończ misję „Gwiazdy wieczoru” (Rozdział 4).",
    38: "Ukończ misję „Skok na VCIA” (Rozdział 4).",
    39: "Ukończ misję „Operacja Dzika Chwała” (Rozdział 5).",
    58: (
        "Obrabuj wszystkie 22 banki: 14 małych oddziałów (dostępne po misji „Zdolności "
        "kredytowe”, Rozdz. 3; kasetka i sejf) oraz 8 dużych skarbców (dostępne po zadaniu "
        "„Tam gdzie są pieniądze…”, Rozdz. 4; skarbiec, kasetka i sejf)."
    ),
    59: "Dostępne po misji „Zdolności kredytowe” (Rozdz. 3).",
    63: "Zbierz 30 z 34 publikacji: 27 magazynów i komiksów + 7 wymian książek.",
    64: (
        "Zestrzel 100 ze 125 różowych figurek kokainowych flamingów (zestrzelenie 50 "
        "odblokowuje kod)."
    ),
    66: (
        "Odkryj 70 z 79 stylów: tatuaże z magazynów (skanowane aplikacją WAiNK) + luksusowe "
        "zegarki."
    ),
    70: "Traf piłką do 90 ze 100 różnych obręczy do koszykówki na mapie.",
    71: "Zdobądź 50 z 66 standardowych broni: 53 palne, 9 broni białych i 4 materiały wybuchowe.",
    72: (
        "Zbadaj lornetką 100 z 255 gatunków w 7 grupach zwierząt (różne rasy psów i kotów "
        "liczą się osobno)."
    ),
}

STORY_NOTES_EN: dict[int, str] = {
    2: "Trophy: Just Like Paradise",
    4: "Unlocks workshops / Coastal Auto Care",
    9: "Unlocks Kenton's shipwreck treasure hunt",
    11: "Lucia's release from prison",
    12: "Unlocks the BuckMe banking app",
    20: (
        "Story lock window: temporarily locks several Leonida Keys side activities once triggered "
        "— finish nearby tasks first."
    ),
    22: "Completes Chapter 1; Trophy: Paradise Lost",
    24: (
        "Missable: complete before starting 'Slam Dunk', otherwise police recover the ambulance "
        "and the mission disappears permanently. Optional — does not affect 100% completion "
        "or Platinum."
    ),
    27: "Unlocks vehicle theft and tracker registration",
    28: "Listed as 'Got Pills?' in some sources",
    31: "Restores character switching; Trophy: Trust",
    32: "Unlocks pawn shops and Bret's hunting targets",
    34: "Requires $15,000; completes Chapter 2",
    35: "Trophy: T**s Ass Drug Money",
    37: "Unlocks the Cut-off Tool for SCOOP containers",
    41: "Unlocks Tyrone's side questline",
    48: "Two separate setup meetings",
    49: "Unlocks Dye Pack Jammer, 14 small banks, and 7 payday loan shops",
    50: "Unlocks Randy's Wish List car thefts",
    51: "Heist reconnaissance mission",
    60: "Chapter 3 finale; Trophy: Break the Bank",
    61: "Trophy: Vice City, Baby!",
    64: "Introduces Abe Gonzalez",
    77: "Trophy: Family Matters",
    78: "Trophy: DWNFALL",
    83: "Trophy: Hi-Jacked",
    85: "Chapter 4 finale; Trophy: Top Of The World, Ma",
    89: "Choice: help Mattia or refuse",
    90: "Trophy: Snow Storm",
    91: (
        "Point of no return before the Chapter 5 finale — create a manual save first to finish "
        "open activities."
    ),
    92: "Story finale (3 endings); Trophy: You Gotta Know When to Get Off",
    93: (
        "Optional story task ($150,000 transfer via the BuckMe app) — counted separately, "
        "does not affect 100% completion or Platinum."
    ),
}

STORY_NOTES_PL: dict[int, str] = {
    2: "Trofeum: „Raj na ziemi”",
    20: (
        "Blokada fabularna (okno czasowe): po uruchomieniu blokuje tymczasowo część zadań "
        "pobocznych w Leonida Keys — najpierw dokończ lokalne aktywności."
    ),
    22: "Kończy Rozdział 1; Trofeum: „Raj utracony”",
    24: (
        "Zadanie pomijalne: ukończ je przed misją „Wsad”, inaczej policja odzyska karetkę i "
        "zadanie przepadnie. Opcjonalne — nie wpływa na 100% ukończenia ani Platynowe Trofeum."
    ),
    31: "Przywraca przełączanie postaci; Trofeum: „Zaufanie”",
    35: "Trofeum: „C**e, dupa, hajs z towaru”",
    60: "Finał Rozdziału 3; Trofeum: „Rozbić bank”",
    61: "Trofeum: „Vice City, skarbie!”",
    77: "Trofeum: „Sprawy rodzinne”",
    78: "Trofeum: „DWNPLASK”",
    83: "Trofeum: „Porwanie siłowe”",
    85: "Finał Rozdziału 4; Trofeum: „Na szczycie świata”",
    90: "Trofeum: „Burza śnieżna”",
    91: (
        "Punkt bez powrotu przed finałem Rozdziału 5 — wykonaj ręczny zapis gry, aby nie stracić "
        "dostępu do otwartych aktywności."
    ),
    92: "Finał fabuły (3 zakończenia); Trofeum: „Trzeba wiedzieć, kiedy odpuścić”",
    93: (
        "Opcjonalne zadanie fabularne (przelew 150 000 $ przez aplikację BuckMe) — liczone osobno, "
        "nie wpływa na 100% ukończenia ani Platynowe Trofeum."
    ),
}

SIDE_QUEST_NOTES_EN: dict[int, str] = {
    1: "Introduces vehicle theft jobs",
    3: "Available after mission 'Island Dreams'",
    4: "Kenton disappears after Ch. 1 and returns before Ch. 3",
    5: "Trophy: This Was No Boat Accident",
    6: "Night only (in-game nighttime): investigate sightings in Grassrivers after dark.",
    8: "Night only (in-game nighttime): track down Mr. Mangrove in Grassrivers after dark.",
    9: "Port Gellhorn",
    11: "Available after mission 'Coffee Break'",
    12: "Trophy: Fair Game + 1% toward 100%",
    13: "Available after mission 'Moses'",
    16: "Ambrosia region",
    21: (
        "Time-sensitive encounter: accept and finish immediately when it spawns on the map "
        "before the timer/window expires."
    ),
    23: "Unlocks jewelry stores for Smash N Grabs",
    24: (
        "Chapter 3 side gig for Yasmani involving ATM hits (counts toward Strangers & Freaks) "
        "— check your phone to start."
    ),
    26: "Chapter 3 theft gig to steal the Gold Blammer (counts toward Strangers & Freaks).",
    27: "Chapter 3 bank heist gigs for Yasmani (counts toward Strangers & Freaks).",
    28: "Unlocks 8 large bank vaults across Vice City",
    30: "Available after mission 'Clonin' Keys, Makin' Gs'",
    34: "Trophy: Supply & Demand",
    35: "Available after mission 'Tyrone'",
    36: "Trophy: Spin On This!",
    52: "Solo only: approach Eddie Acosta's party alone without your partner.",
    53: "Available after collecting all 15 No Flusher tags",
    57: (
        "Solo only: triggered by arriving alone without your partner — switch or dismiss your "
        "companion first."
    ),
    59: "Trophy: The Lone Rider",
    64: "Trophy: Road to Rehabilitation",
}

SIDE_QUEST_NOTES_PL: dict[int, str] = {
    3: "Dostępne po misji „Island Dreams”",
    5: "Trofeum: „To nie był żaden wypadek”",
    6: "Dostępne wyłącznie w nocy (czas w grze) na terenie Grassrivers — wypatruj ikony po zmroku.",
    8: "Dostępne wyłącznie w nocy (czas w grze) na bagnach Grassrivers — pomóż Kirkowi po zmroku.",
    11: "Dostępne po misji „Przerwa na kawę”",
    12: "Trofeum: „Zwierzyna łowna” + 1% do 100%",
    13: "Dostępne po misji „Moses”",
    21: "Zadanie czasowe: pojawia się tymczasowo na mapie — wykonaj je od razu, zanim zniknie.",
    24: (
        "Zlecenie poboczne dla Yasmaniego (akcje przy bankomatach) od Rozdziału 3 — zalicza się "
        "do wymogu trofeum „Nieznajomi i dziwacy”."
    ),
    26: (
        "Zlecenie kradzieży złotego Blammera od Rozdziału 3 — zalicza się do wymogu trofeum "
        "„Nieznajomi i dziwacy”."
    ),
    27: (
        "Zlecenia napadów bankowych na rzecz Yasmaniego w Rozdziale 3 — zaliczają się do wymogu "
        "trofeum „Nieznajomi i dziwacy”."
    ),
    30: "Dostępne po misji „Ukradnij Zorrusso dla Randy'ego”",
    34: "Trofeum: „Popyt i podaż”",
    35: "Dostępne po misji „Tyrone”",
    36: "Trofeum: „Zakręć tym!”",
    52: "Wymóg solo: pojedź na imprezę Eddiego Acosty w pojedynkę, bez towarzysza.",
    53: "Dostępne po zebraniu 15 tagów No Flusher",
    57: "Wymóg solo: podejdź do zadania Billy'ego samotnie (oddziel się wcześniej od partnera).",
    59: "Trofeum: „Samotny jeździec”",
    64: "Trofeum: „Droga do resocjalizacji”",
}

COLLECTIBLE_NOTES_EN: dict[int, str] = {
    1: "Full set unlocks the Bubblegum screen filter",
    11: "Smallest and fastest set (12 cards)",
    13: "Second smallest set (18 cards)",
    19: "Leonida Keys — Chapter 1 (complete right away during the story)",
    20: "Mariana County (west coast of Capri) — Jason + Lucia (2 sessions)",
    21: "Kelly County (Buckskin Swamp, dock near the tower) — Jason + Lucia (2 sessions)",
    22: "Kelly County (Camp Moonflower on Emerald River) — Jason + Lucia (2 sessions)",
    23: "Kelly County (Manifest Canyon near tracks and bridge) — Jason + Lucia (2 sessions)",
    24: "Leonard County (rocky point east of Waning Sands) — Jason + Lucia (2 sessions)",
    25: "Lummox County (old mill south of Moreau) — Jason + Lucia (2 sessions)",
    26: "Lummox County (Mount Kalaga National Park by the tower) — Jason + Lucia (2 sessions)",
    27: "Lummox County (northwest of Tallaloko above waterfall) — Jason + Lucia (2 sessions)",
    28: "Lummox County (Ascent Mountain peak — unlocks last, together)",
    29: "Shipwreck with 10 gold doubloons (available after mission 'Island Dreams')",
    30: "Shipwreck (5 treasures)",
    31: "Shipwreck (7 treasures)",
    32: "Shipwreck (6 treasures)",
    33: "Shipwreck (6 treasures)",
    34: "Shipwreck (6 treasures)",
    35: "5 treasures (Belpoint Strait) + 6 treasures (Bobcat Dive Site)",
    36: "Part of the 397 total stunts pool",
    37: "Part of the 397 total stunts pool",
    38: "Part of the 397 total stunts pool",
    39: "Part of the 397 total stunts pool",
    45: (
        "Collect all 15 No Flusher tags to unlock the Strangers & Freaks side quest "
        "'The Final Flush'"
    ),
}

COLLECTIBLE_NOTES_PL: dict[int, str] = {
    29: "Wrak z 10 złotymi dublonami (dostępne po misji „Island Dreams”)",
    45: (
        "Zbierz wszystkie 15 tagów No Flusher, aby odblokować zadanie poboczne "
        "Nieznajomych i dziwaków „Ostateczne spłukanie”."
    ),
}
