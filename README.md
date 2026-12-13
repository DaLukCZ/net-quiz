# NetQuiz

- Kvízová appka na opakování látky - počítačové sítě a webové technologie.
- na fixy kdyžtak pište, nebo můžu dát collaboratora
---

## Důležité

- Sítě otázky nemusí být vždy správně - část vznikla pomocí AI analýzy z prezentací
- Učitel může otázky kdykoliv změnit, přidat nebo odebrat
- Hodně otázek v appce má záměrně jasnou odpověď - jsou na naučení látky, ne na trénink zkoušky. Na přesnější simulaci zkoušky (1:1 odpovědi) je lepší projít tahak
- DNS učitel řadí do 5. (relační) vrstvy, i když správně patří do aplikační - u zkoušky napiš relační (Internet ti řekne, že patří do aplikační)
---

# Jak se připravit

## AP4PS - Počítačové sítě

### 1. Projít `Sítě_2026_tahák.pdf`

Leaknuté otázky - ale nemusí být všechny správně nebo aktuální.

### 2. Projít všechny otázky v appce

Ideálně přes **Procházení**, ať si projdeš i otázky, které by se v testech mohly objevit.

V appce jde zapnout **Jen leaknuté** (v kvízu, procházení i adaptivním učení) - zůstane 197 otázek, které opravdu byly v testu, bez vygenerovaných od AI.

### 3. Udělat pár zkušebních testů

U skutečné zkoušky je 25 otázek a 30 minut času. V **Nastavit kvíz → Zkouška** se to nastaví samo

---

Na zkoušku je povolená tužka s papírem - na převody, adresy, ...

Kurz na Moodlu:  
- https://moodle.utb.cz/course/view.php?id=16491

Heslo (asi):
- site

---

## AP4TW - Technologie www

> **Všech 76 otázek je 1:1 z testu**

---

## AP5PW - Pokročilé webové technologie

> Dřív AP4PW. Ostrá sada otázek neunikla - jsou to otázky, které si lidi zapamatovali po testu, a látka z přednášek

### 1. Projít `AP5PW_tahák.pdf`

### 2. Projít otázky v appce

146 otázek, začni kategorií **Padlo v testu** (40 otázek). Špatné odpovědi jsou vymyšlené, v testu můžou být jiné.

### 3. Pozor na chytáky

- Routa je v pořadí `controller/action/id` - v testu bývá prohozená
- Singleton / Scoped / Transient - stejná otázka, jen jinak napsaná
- View vs ViewModel
- Many-to-many: podle starých slidů ho EF nepodporuje, ve skutečnosti ho EF Core 5+ podporuje

U zkoušky je 20 otázek na 15 minut (ABCD, občas víc správných), minimum je 10,1 bodu. Body z projektu se přičtou až po splnění minima. Režim **Zkouška** má stejný čas i minimum.

--- 

# Spuštění

1. Nainstaluj Python  
   *(a při instalaci zaškrtni `Add Python to PATH`)*

2. Ve složce `net-quiz` spusť:

```py
start.py
```

3. Jestli se neotevřelo autmaticky, tak otevři:

```txt
http://localhost:8000/net-quiz/
```

---

# Nefunguje to?

Zkus:

- zkontrolovat, že běží server (`start.py`) a že ho nemáš spuštěný dvakrát
- použít `http://127.0.0.1:8000/net-quiz/` místo `localhost`

Výsledky, pokrok v učení a tvoje úpravy otázek jsou uložené v prohlížeči. Když smažeš data stránek, přijdeš o ně.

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
      "difficulty": "easy",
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

# Podpora

Pokud ti appka pomohla, můžeš poslat pár korun na podporu projektu xdd

```txt
2081256014/3030
```

# Ukázky

## Moje předměty

<img src="./screenshots/home.jpg" width="100%">

## Přehled předmětu

<img src="./screenshots/dashboard.jpg" width="100%">

## Test

<img src="./screenshots/quiz.jpg" width="100%">

## Procházet otázky

<img src="./screenshots/browse-questions.jpg" width="100%">
