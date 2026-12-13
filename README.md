# NetQuiz

Appka na přípravu na zkoušky na UTB. Otázky si můžeš procházet, učit se je nebo si dát test nanečisto, který vypadá jako v Moodlu.

| Předmět | Otázek | Z testu |
| --- | --- | --- |
| **AP4PS** - Počítačové sítě | 800 | 197 leaknutých |
| **AP4TW** - Technologie www | 76 | všechny |
| **AP5PW** - Pokročilé webové technologie | 225 | 40 zapamatovaných po testu |

Našel jsi chybu nebo máš nové otázky? Napiš mi nebo založ [issue](https://github.com/DaLukCZ/net-quiz/issues). Když budeš chtít přispívat víc, přidám tě jako collaboratora.

<img src="./screenshots/home.jpg" width="100%">

---

# Spuštění

1. Nainstaluj [Python](https://www.python.org/downloads/) a při instalaci zaškrtni `Add Python to PATH`
2. Stáhni si projekt (**Code → Download ZIP**) a rozbal ho
3. Spusť `start.py` (dvojklikem, nebo `python start.py`)

Appka se otevře sama. Když ne, otevři http://localhost:8000/net-quiz/

**Nefunguje to?**

- Zkontroluj, že `start.py` běží a že ho nemáš spuštěný dvakrát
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

Povinné je jen `questions`. `order` je pořadí v seznamu, `exam` podoba zkoušky a `materials` PDF ze složky `pdf/`. `id` otázek musí být jedinečné napříč všemi předměty. Otázka s `"leaked": true` opravdu byla v testu - když je označená jen část otázek, objeví se přepínač **Jen leaknuté**.

| `type` | Odpověď |
| --- | --- |
| `single`, `multi` | `answers` s `correct` u každé možnosti |
| `image` | jako `single` + `"image": "../images/soubor.jpg"` |
| `boolean` | `"correct": true` |
| `number` | `"correct": 32`, nepovinně `"tolerance": 1` |
| `text` | `"correct": ["dns", "domain name system"]` |
| `open` | `"answer": ["bod 1", "bod 2"]`, hodnotíš se sám |
| `fillcode` | `"code": "var x = ___1___;"`, `"blanks": ["5"]`, `"wordbank": ["5", "6"]` |

## Kontrola po úpravách

Potřebuješ [Node.js](https://nodejs.org). Zkontroluje otázky ve všech předmětech i logiku appky:

```bash
node --test
```

---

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
