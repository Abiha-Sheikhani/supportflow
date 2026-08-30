# SupportFlow API

Base URL: `http://localhost:4000/api`

Authentication uses an HTTP-only cookie named by `COOKIE_NAME`. Browser requests should include credentials.

## Auth

### POST `/auth/register`
```json
{"name":"Ayesha Khan","email":"customer@example.com","password":"StrongPass123!"}
```

### POST `/auth/login`
```json
{"email":"customer@example.com","password":"StrongPass123!"}
```

### GET `/auth/me`
Returns the current authenticated user.

### POST `/auth/logout`
Clears the session cookie.

## Tickets

### POST `/tickets`
Customer-only in normal use. Creates a ticket, attempts AI triage, and auto-assigns an active agent by AI category when available.

```json
{"subject":"Charged twice for my order","description":"I was charged twice for order #88291 and need one payment refunded.","category":"Billing"}
```

### GET `/tickets`
Authenticated ticket list. Customers see their own tickets; agents see tickets assigned to them; admins see all tickets.

Optional query parameters: `status`, `priority`, `search`.

### GET `/tickets/:id`
Ticket plus conversation. Ownership/assignment is enforced server-side.

### POST `/tickets/:id/triage`
Runs AI triage again and returns structured suggestions. It never finalizes ticket fields automatically.

### PATCH `/tickets/:id`
Agents/admins can update category, priority, status, reviewed AI fields, and assignment. Resolved tickets are locked from normal workflow changes.

### POST `/tickets/:id/messages`
Persists a message and emits a Socket.IO `ticket:message` event. An agent response moves an Assigned ticket to In Progress.

```json
{"content":"We are reviewing the duplicate charge now."}
```

### POST `/tickets/:id/resolve`
Requires support staff and a non-empty resolution note. Emits `ticket:resolved` and `ticket:updated`.

```json
{"resolutionNote":"Duplicate payment confirmed; refund initiated for the extra charge."}
```

### POST `/tickets/:id/reopen`
Reopens a resolved ticket to `In Progress`.

### GET `/tickets/stats`
Returns actual counts by status, high-priority count, and resolution rate.

## Agents

### GET `/agents`
Agent/admin only. Returns active support agents for assignment UIs.

## Socket.IO events

Connect to the backend origin, sending credentials.

- `ticket:join` — client sends ticket id to join the room.
- `ticket:leave` — client sends ticket id to leave the room.
- `ticket:message` — server event containing `{ message, ticket }`.
- `ticket:updated` — server event containing `{ ticket }`.
- `ticket:resolved` — server event containing `{ ticket }`.

## Security behavior

The backend performs role and ownership checks on every protected resource. The Gemini API key is never accepted from the browser; it is loaded only from the backend environment.
