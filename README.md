# RedGhost Coffee Shop: voice booking agent

Book a café table by talking to an AI agent, in Spanish or English, and watch the reservation appear on a live calendar. Built with ElevenLabs, Flask, PostgreSQL and React. The café is fictional.

## How it works
1. The visitor enters a name and phone number and starts talking in the browser.
2. The ElevenLabs agent calls the Flask API to check availability and create the booking.
3. Flask applies the rules and PostgreSQL stores the reservation.
4. Every open calendar shows it within a few seconds.

**The agent talks, the API decides.** The agent can only offer times the API has confirmed.

## Engineering notes
- **No double bookings:** a PostgreSQL exclusion constraint rejects overlapping reservations for the same table. A test sends 30 requests, 10 at a time, for the last two tables and only two succeed.
- **Safe retries:** repeating the same booking returns the existing one.
- **Private by design:** the public calendar shows only a first name and party size, never full names, phone numbers, notes or codes.
- **Protected credentials:** the browser only receives a short-lived signed URL, agent tools require a shared secret, and voice sessions are rate limited.

## Run it
```bash
cp .env.example .env
docker compose up --build
```
Open http://localhost:8000. The calendar works without ElevenLabs keys; voice needs them, plus a public URL for the agent tools. Agent setup is in [docs/AGENTE.md](docs/AGENTE.md) (Spanish).

## Tests
```bash
docker compose up -d db
docker compose exec db createdb -U app restaurant_test
cd backend && pip install -r requirements-dev.txt && pytest
```

## Frontend development
```bash
cd frontend && npm install && npm run dev
```
Requests to `/api` go to http://localhost:8000.
