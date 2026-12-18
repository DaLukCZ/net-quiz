# NetQuiz

Appka na přípravu na zkoušky na UTB. Otázky si můžeš procházet, učit se je nebo si dát test nanečisto, který vypadá jako v Moodlu.

| Předmět | Otázek | Z testu |
| --- | --- | --- |
| **AP4PS** - Počítačové sítě | 800 | 197 leaknutých |
| **AP4TW** - Technologie www | 76 | všechny |
| **AP5PW** - Pokročilé webové technologie | 225 | 40 zapamatovaných po testu |
| **AP5AC** - Analogová a číslicová technika | 102 + generované příklady | 51 z leaků |

Našel jsi chybu nebo máš nové otázky? Napiš mi nebo založ [issue](https://github.com/DaLukCZ/net-quiz/issues). Když budeš chtít přispívat víc, přidám tě jako collaboratora.

<img src="./screenshots/home.jpg" width="100%">

---

# Spuštění

1. Stáhni si projekt (**Code → Download ZIP**) a celý ho rozbal
2. Spusť ho podle systému:
   - **Windows** - dvojklik na `start.bat`, nic se neinstaluje. Když se ozve modré okno SmartScreen, dej **Další informace → Přesto spustit**
   - **Linux a Mac** - v terminálu ve složce projektu `python3 start.py`. Když Python nemáš, stáhni ho [tady](https://www.python.org/downloads/)

Na Windows s Pythonem funguje i `start.py`, je to to samé.

Appka se otevře sama. Když ne, otevři http://localhost:8000/net-quiz/

**Nefunguje to?**

- Zkontroluj, že okno se serverem je otevřené a že ho nemáš spuštěný dvakrát
- Zkus http://127.0.0.1:8000/net-quiz/ místo `localhost`

Výsledky, pokrok v učení a tvoje úpravy otázek jsou uložené v prohlížeči. Když smažeš data stránek, přijdeš o ně.

---

# Co appka umí

- **Procházení** - otázky po tématech, řešení hned
- **Adaptivní učení** - častěji se vrací to, co ti nejde
- **Trénink** - test s řešením po každé otázce
- **Zkouška** - test na čas, řešení až na konci, u AP4PS a AP5PW se nastaví stejně jako ta skutečná
- **Studijní materiály** - taháky v PDF přímo v appce

---

# Jak se připravit

- Učitel může otázky kdykoliv změnit, přidat nebo odebrat
- Část otázek vznikla pomocí AI, takže nemusí být vždy správně
- Hodně otázek má záměrně jasnou odpověď - jsou na naučení látky, v testu to bude těžší

## AP4PS - Počítačové sítě

**Zkouška:** 25 otázek, 30 minut. Povolená je tužka s papírem na převody, adresy, ...

1. Projdi `Sítě_2026_tahák.pdf` - leaknuté otázky, ale nemusí být všechny správně nebo aktuální
2. Projdi otázky v appce, ideálně přes **Procházení**. Když nemáš čas, zapni **Jen leaknuté** a zůstane 197 otázek bez těch vygenerovaných od AI
3. Dej si pár testů v režimu **Zkouška**

> DNS učitel řadí do 5. (relační) vrstvy, i když správně patří do aplikační. U zkoušky napiš relační.

Kurz na Moodlu: https://moodle.utb.cz/course/view.php?id=16491 (heslo asi `site`)

## AP4TW - Technologie www

Všech 76 otázek je 1:1 z testu, takže stačí projít je. V PDF jsou v `www_76_otazek.pdf`.

## AP5PW - Pokročilé webové technologie

**Zkouška:** 20 otázek, 15 minut, ABCD a občas víc správných. Minimum je 10,1 bodu, body z projektu se přičtou až po jeho splnění.

1. Projdi `AP5PW_tahák.pdf` (předmět se dřív jmenoval AP4PW)
2. Projdi otázky v appce, začni tématem **Padlo v testu**. Ostrá sada neunikla, tohle si lidi zapamatovali po testu. Špatné odpovědi jsou vymyšlené, v testu můžou být jiné. Ostatní témata jsou z taháku a přednášek
3. Dej si pár testů v režimu **Zkouška**

Pozor na chytáky:

- Routa je v pořadí `controller/action/id` - v testu bývá prohozená
- Singleton / Scoped / Transient - stejná otázka, jen jinak napsaná
- View vs ViewModel
- Many-to-many: podle starých slidů ho EF nepodporuje, ve skutečnosti ho EF Core 5+ podporuje
- Liskov: v taháku je příklad s 2D a 3D deskou obráceně. Podle přednášky smí 3D deska dědit z 2D, opačně se princip porušuje

## AP5AC - Analogová a číslicová technika

**Zkouška:** papírová, 4 příklady po 3 bodech + 4 teoretické otázky po 2 bodech, celkem 20 bodů. Na E je potřeba aspoň 7 bodů a z toho aspoň 6 z příkladů. Hodnocení: A 20–18, B 17–16, C 15–14, D 13–11, E 10–7, F 6–0.

- Body jsou jen za postup, výsledek bez rovnic = 0. Proudy a napětí musí mít šipky
- Na předtermínu se test nemusí odevzdat a pak se nepočítá jako pokus
- Docházka se zapisovala na papír na 3. a 2. přednášce od konce. Nejlepší je chodit na poslední 4 přednášky, ať máš možnost jít na předtermín
- Prý když někoho chytne při podvádění, bere mu všechny termíny

U tohoto předmětu se nespouští klasický test, adaptivní učení ani procházení otázek. Místo nich jsou v menu (a v pravém panelu Procvičování) čtyři nástroje:

- **Příklady** - náhodné příklady jako ze zkoušek (diody, tranzistory, A/D převodník, číslicovka, hradla a K-mapy, teorie v praxi). Kontrola hned, po chybě nápověda a druhý pokus, „Neumím, nauč mě“ ukáže výklad, „Ukázat směry správně“ dokreslí šipky. Pod příkladem je fotka papíru ze zkoušky
- **Editor hradel** - úlohy ze zkoušek krok za krokem (tabulka, K-mapa, funkce) a stavba obvodu z hradel s živou simulací a kontrolou
- **Na naučení** - 40 teoretických otázek jako kartičky, nahoře přesná znění z leaků, Umím / Ještě ne
- **Zkouška nanečisto** - 4 příklady a 4 otázky z leaků, na konci známka a jestli to stačí na E

<img src="./screenshots/ap5ac-priklad.jpg" width="49%"> <img src="./screenshots/ap5ac-kmapa.jpg" width="49%">

*Vlevo příklad se Zenerovou diodou i s dokreslenými šipkami, vpravo K-mapa jako na tabuli.*

<img src="./screenshots/ap5ac-hradla.jpg" width="100%">

*Editor hradel: poloviční sčítačka jen z NAND. Oranžové dráty vedou log. 1, vstupy se přepínají kliknutím.*

Jak se připravit:

1. **Příklady** - každé téma, dokud nejde napoprvé. Počítej na papír i s šipkami
2. **Na naučení** - filtr „Z leaků“, odpověď si řekni nebo nakresli a pak se ohodnoť
3. **Zkouška nanečisto** - pár pokusů se stopkami

Pozor na:

- Jednotky vždy mA a kΩ, čísla s desetinnou čárkou
- Šipky se nakreslí jednou a neotáčí se. Záporná hodnota se píše s mínusem (U<sub>D</sub> = −0,7 V)
- K-mapa jako na tabuli: nahoře X3X2, vlevo X1X0, pořadí 00 01 11 10, kombinace 10–15 jsou N

---

# Přidat vlastní předmět

**Pro všechny:** dej soubor do složky `json/` a obnov stránku. Předmět se objeví sám, v kódu se nic nenastavuje.

**Jen pro sebe:** v appce **Moje předměty → Nový předmět**, uloží se do prohlížeče.

```json
{
  "meta": {
    "title": "Název předmětu",
    "order": 4,
    "exam": { "questions": 20, "minutes": 15, "minPoints": 10.1 },
    "materials": ["tahak.pdf"]
  },
  "categories": [{ "id": "osi", "label": "OSI model" }],
  "questions": [
    {
      "id": "x_00001",
      "type": "single",
      "category": "osi",
      "question": "Kolik vrstev má model OSI?",
      "answers": [
        { "text": "7", "correct": true },
        { "text": "4", "correct": false }
      ],
      "explanation": "Nepovinné vysvětlení."
    }
  ]
}
```

Povinné je jen `questions`. `order` je pořadí v seznamu, `exam` podoba zkoušky a `materials` PDF ze složky `pdf/`. `features` zapne pohledy navíc, zatím je má jen AP5AC (`drill`, `gateEditor`, `learn`, `paperExam`). `hideViews` naopak běžné pohledy schová, AP5AC tak nemá `quiz-setup`, `quiz`, `adaptive` ani `browse`. `id` otázek musí být jedinečné napříč všemi předměty. Otázka s `"leaked": true` opravdu byla v testu - když je označená jen část otázek, objeví se přepínač **Jen leaknuté**.

| `type` | Odpověď |
| --- | --- |
| `single`, `multi` | `answers` s `correct` u každé možnosti |
| `image` | jako `single` + `"image": "../images/soubor.jpg"` |
| `boolean` | `"correct": true` |
| `number` | `"correct": 32`, nepovinně `"tolerance": 1` |
| `text` | `"correct": ["dns", "domain name system"]` |
| `open` | `"answer": ["bod 1", "bod 2"]`, hodnotíš se sám, nepovinně `"answerImages"` |
| `fillcode` | `"code": "var x = ___1___;"`, `"blanks": ["5"]`, `"wordbank": ["5", "6"]` |

# Ukázky

<img src="./screenshots/quiz.jpg" width="100%">

<img src="./screenshots/dashboard.jpg" width="100%">

<img src="./screenshots/browse-questions.jpg" width="100%">

---

# Podpora

Pokud ti appka pomohla, můžeš poslat pár korun na podporu projektu xdd

```txt
2081256014/3030
```
