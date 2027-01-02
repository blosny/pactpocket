# PactPocket

[Türkçe](README.md) | **English**

**Save as you spend, let your agent watch the price, and approve every payment yourself.**

### [Open the live demo: pactpocket-l9g9.vercel.app](https://pactpocket-l9g9.vercel.app/)

No setup or sign-up needed. The **Rehberle gez** (guided tour) button walks you through the whole flow in 9 short steps. The demo interface and the screenshots below are in Turkish.

[![Welcome screen](docs/giris.png)](https://pactpocket-l9g9.vercel.app/)

PactPocket is a web demo of a feature designed to live inside Paycell, Turkcell's payment app. Every goal gets its own pot, and every pot has its own shopping agent.

> This is a prototype. Spending, payments, companies and prices are simulated; no real money moves and there is no real Paycell integration. Your pots are stored in your own browser; clearing cookies removes them.

## Key features

| Feature | What it does for you |
|---|---|
| **Open a pot with a sentence** | Writing "Phone, no more than 20 thousand" (in Turkish) is enough. The system never makes up a budget; if you leave it out, it asks. |
| **Save as you spend** | A share of every purchase, at a rate you set, goes into your pots. |
| **An agent that explains itself** | It shows what it picked and why, and what it ruled out and why. You can change the pick. |
| **Late warning** | If the money won't be ready for the flight or before the agent's permission ends, it says so and works out the monthly amount needed. |
| **"I suggest not buying now"** | When the price is high, the agent doesn't push a sale. It suggests waiting. |
| **No payment without approval** | If the price changes, no money is taken and you are asked again with the new price. |
| **Wedding preparation list** | A jewellery purchase leads to a question, not an assumption. Monthly amounts are worked out for your wedding month. |
| **Save together** | Family members add money to the same pot; only you approve the payment. |
| **Agent log** | Every move by the agent, the money and the rules is on record. |

## A closer look

### Write what you want and the pot opens

Everyday ways of writing an amount are understood, such as "3000", "20 bini geçmesin" (no more than 20 thousand), "sekiz bin lira" (eight thousand lira) or "2.500,50 TL". If you don't give a budget, you see the price range in the catalogue and are asked for one. If a product isn't in the catalogue, no pot is opened and you get a list of things you can try.

![Pot form showing the price range and asking for a budget when none was given](docs/butce.png)

<sub>Demo catalogue: flights, headphones, phones, bicycles, design software subscriptions, food processors, toasters, air fryers, coffee machines, blenders.</sub>

### Save as you spend

"1 ay ilerlet" (advance 1 month) brings in a sample month of account activity. You can see line by line how much of each purchase went to your pots, and saving stops when a pot is full.

![Pots, the spending list and suggestions based on spending](docs/harcamalar.png)

Spending can also lead to pot suggestions (food delivery → air fryer, for example). The line behind a suggestion is highlighted, and the analysis can be turned off. Health spending is never used for suggestions.

### No transfers without asking, and a warning if you'll be late

Opening a pot doesn't start a regular transfer. The app suggests an amount, shows when the pot would fill up either way, and leaves the decision to you.

<img src="docs/aylik.png" alt="Question asking whether to transfer a monthly amount to the phone pot" width="620">

If the money won't be there in time, the agent warns you and works out the amount that would get you there. For flights it looks at the month of the flight; for other products, at the end of the agent's permission.

<img src="docs/yetisme.png" alt="Warning that the money may not be ready in time, with a suggested monthly amount" width="620">

### The agent searches and tells you why

The pot page brings together the agent's pick, its reasoning, the remaining options and the price history. The "Aradığı" (looking for) line shows which criteria were understood from your sentence.

![Pot page: the agent's pick, remaining options, saving together and price history](docs/pot.png)

**The final choice is yours.** Every option that was ruled out comes with a reason. If you choose one of the remaining options with "Bunu seç" (pick this), the agent tracks that one instead.

<img src="docs/secenekler.png" alt="A flight chosen by the user, the remaining options and why the others were ruled out" width="620">

The agent doesn't change its pick over small differences. When it does, the pot page shows the previous pick and the reason.

### It can tell you not to buy yet

If today's price is at least 8% above the product's lowest price of the last 6 months, the agent suggests waiting; otherwise it says the price looks good. The agent can't know tomorrow's price, it only looks at the past. That's why the decision stays with you.

<img src="docs/bekle.png" alt="The agent suggesting to wait because the price is high" width="620">

If you paid less than the product's average price over the previous 6 months, you see the difference. This isn't profit, it's money you didn't spend.

<img src="docs/tasarruf.png" alt="Savings shown after a payment" width="620">

### If the price changes, no money is taken

You approve the price you see on the screen. If the seller raises it in the meantime, the payment stops and you are asked again with the new price. Try it yourself with "Demo: satıcı fiyatı artırsın" (demo: let the seller raise the price) on the pot page.

![Payment stopped because the price went up, asking for approval again](docs/fiyat.png)

If something is wrong with the product, you can ask for a refund. The money returns to the same pot and the agent doesn't suggest that product again.

### Wedding preparation

When a jewellery purchase shows up, nothing is assumed. The site asks **"Evlilik hazırlığın mı var?"** (are you preparing for a wedding?). If you say yes, all the items open in a single list; if you say no, it doesn't ask again. Both answers can be undone.

When you choose the wedding month, the monthly amounts are calculated to get you there in time. No pot ever opens on its own.

![Wedding preparation list: items, wedding month and monthly amounts](docs/evlilik.png)

### Save together, by your own rules

<table>
  <tr>
    <td valign="top" width="50%">
      <b>Family contributions</b><br>
      Your family can add money to the pot with a Paycell transfer (simulated in the demo). You can see who put in how much.<br><br>
      <img src="docs/birlikte.png" alt="Who contributed how much to a shared pot">
    </td>
    <td valign="top" width="50%">
      <b>Saving and permission rules</b><br>
      Choose a rate by purchase size or round up the change, and add a monthly transfer. The agent has a spending limit and an end date; once it expires, payments are refused.<br><br>
      <img src="docs/kurallar.png" alt="Saving rates of a pot and the agent's permission settings">
    </td>
  </tr>
</table>

### Every decision is on record

Entries are grouped by month and can be filtered by type: agent, money, security, you. The "Kuralları dene" (test the rules) section tries to pay with another pot's money and to pay above the limit; both are stopped.

![Agent log: an attempt to use another pot's money was blocked](docs/gunluk.png)

### Works well on phones too

<table>
  <tr>
    <td><img src="docs/mobil-potlar.png" alt="My pots screen on a phone" width="250"></td>
    <td><img src="docs/mobil-pot.png" alt="Pot page on a phone" width="250"></td>
    <td><img src="docs/mobil-gunluk.png" alt="Agent log on a phone" width="250"></td>
  </tr>
</table>

## How does it work?

```mermaid
flowchart LR
    A[Purchase] -->|rate by purchase size| B[Goal pot]
    B --> C[The pot's agent searches and tracks]
    C --> D{Is there enough in the pot?}
    D -->|No| C
    D -->|Yes| E[User approval]
    E --> F{Rule engine}
    F -->|Allow| G[Simulated Paycell payment]
    F -->|Ask again| E
    F -->|Refuse| H[No money is taken]
    G --> I{Any problem?}
    I -->|Yes| B
    I -->|No| J[Completed]
```

## What the agent may do

| The agent can | The agent cannot |
|---|---|
| Search within its own pot's category | Use another pot's money |
| Rule out options that don't fit and say why | Change its own spending limit |
| Check prices again every month | Pay without approval |
| Suggest an option with its reasoning | Invent an option that isn't in the catalogue |

## Where is AI used, and where are rules used?

Gemini does two things: it turns the user's sentence into search criteria, and it picks one of the options that meet those criteria by weighing price, rating and features. Its answer is checked in code; if it contradicts the catalogue, for example about a warranty, its text is not shown. **Decisions about money are made by plain code, not by the model**; the model has no payment tool.

```mermaid
sequenceDiagram
    participant K as User
    participant G as Gemini
    participant M as Rule engine
    participant P as Simulated Paycell
    K->>G: "A morning flight in June, refundable"
    G-->>M: Search criteria
    M->>G: Options that meet the criteria
    G-->>K: Suggestion and reasoning
    K->>M: I approve the price I see
    alt Everything checks out
        M->>P: Payment
    else Price went up
        M-->>K: Approve again with the new price
    else Breaks a rule
        M-->>K: Refused, with the reason
    end
```

Only the sentence written for the pot and the simulated catalogue are sent to the model; balances, names and payment details are not. Reasoning written by AI is labelled as such on the screen. If there is no key, or the price has changed since, rule-based reasoning is shown instead.

## Architecture

```mermaid
flowchart TB
    U[Browser] --> N[Next.js pages and server actions]
    N --> E[Engine: pots, months, agent filtering, payment rules]
    N --> G[Gemini client]
    E --> C[(Simulated catalogue)]
    N --> D[(Compressed state in the visitor's cookie)]
```

## Run it on your computer

You need Node.js 24 or later.

```bash
npm install
npm run dev      # http://localhost:3000
npm test
```

For AI (optional): copy `env.example` to `.env.local`, add your [Google AI Studio](https://aistudio.google.com/apikey) key and restart the server. On the free tier, Google may use the data you send to improve its products, so don't enter real personal data. The default model is `gemini-3.5-flash-lite`; if it is busy or out of quota, the next lightweight model is tried. Use `GEMINI_MODEL` to put another model first.

## Current status

| Part | Status |
|---|---|
| Pots, opening a pot with a sentence, saving, goal forecast | Working (simulated spending) |
| Price history, guided tour, spending analysis, suggestions and wedding list | Working (simulated prices) |
| Agent filtering, price tracking, approval, refunds, limits | Working, tested |
| Gemini connection | Working; tried with a real key |
| Payments and catalogue | Simulated provider and products |
| User sign-in | None; each visitor's demo state lives in their own cookie |
| Online | [Live on Vercel](https://pactpocket-l9g9.vercel.app/) (demo state stays in the browser for 30 days) |
| Data protection (KVKK) | No account or personal data is requested; the demo state is kept only in the visitor's cookies. The site has a [`/gizlilik`](https://pactpocket-l9g9.vercel.app/gizlilik) (privacy) page and a notice under the form |

## Privacy and data protection (KVKK)

KVKK is Turkey's personal data protection law.

- No account, email, phone number or identity details are requested; the demo data is simulated.
- The demo state is kept compressed in the visitor's own browser, in the `pp_demo0`–`pp_demo2` cookies (30 days); they aren't used for advertising or tracking. The server doesn't store it, and "Baştan başla" (start over) resets it.
- The sentence you write when opening a pot goes to Google Gemini. Because Google may use this data for product development on the free tier, users are told not to enter personal information.
- AI doesn't make payment decisions; the rule engine does.
- The API key is not in the repository; it is kept in a server environment variable.
