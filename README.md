# Neo Bank

A responsive neobank dashboard with a server-side Lithic sandbox integration for listing, issuing, freezing and unfreezing virtual cards, plus a financial account inventory. The checking balance, deposits, transfers and transaction history use simulated data stored in the browser.

## Run locally

Requires Node.js 20 or newer. Create a `.env` file in the project root with your Lithic sandbox API key:

```env
LITHIC_API_KEY=your_sandbox_key
```

```sh
npm start
```

Open http://localhost:3000. Run `npm test` to check JavaScript syntax. The local server binds to loopback and accesses the Lithic sandbox only. The API key is kept on the server and `.env` is ignored by Git. Card responses expose only masked card details and management metadata.

## Real banking integration

Lithic offers financial accounts, card issuing and ACH payments. To enable real checking and transfers, confirm ledger and ACH access with Lithic, obtain an approved program and bank partner arrangements, and implement authenticated account-holder enrollment, actual balances and transaction retrieval, verified external bank accounts, and payment initiation.

- [Digital banking](https://docs.lithic.com/docs/digital-banking)
- [Financial accounts](https://docs.lithic.com/docs/financial-accounts)
- [ACH payments](https://docs.lithic.com/docs/ach-overview)
- [Sandbox sign-up](https://docs.lithic.com/docs/sign-up)
