# BuildingCare — Tenant Maintenance System

A full-stack web application for managing tenant maintenance requests, recurring building maintenance, and emergency alerts.

## Features

### Tenant Portal
- Submit maintenance requests with title, category, description, and location
- Attach photos to requests (up to 10 photos, 10MB each)
- Track request status in real-time
- Send and receive messages with building management
- **Emergency flag** — instantly notifies management with audio alert and banner

### Manager Dashboard
- View all work orders with filter by status and category
- Real-time emergency alert banner with audio notification
- Assign work orders to staff
- Add internal notes and update status
- Send completion responses directly to tenants
- Upload photos from the manager side
- Live stats: total, open, in-progress, completed, emergencies

### Maintenance Schedule
- Recurring maintenance tasks for: HVAC, Lighting, Fire System, Electrical, Plumbing
- Frequencies: Weekly, Monthly, Quarterly, Semi-Annual, Annual
- Automatically schedules next due date on completion
- Visual indicators for overdue tasks
- Completion logging with notes

### Real-time (Socket.io)
- Live message delivery between tenant and manager
- Emergency alerts with visual banner and audio beep

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Tailwind CSS |
| Backend | Node.js + Express |
| Database | SQLite (better-sqlite3) |
| Real-time | Socket.io |
| File Uploads | Multer (local storage) |
| Build | Vite |

## Getting Started

```bash
# Install all dependencies
cd server && npm install
cd ../client && npm install

# Start development (both client and server)
# Terminal 1: server
cd server && npm run dev

# Terminal 2: client
cd client && npm run dev
```

Then open:
- **Tenant Portal** → http://localhost:3000/tenant
- **Manager Dashboard** → http://localhost:3000/manager
- **Maintenance Schedule** → http://localhost:3000/maintenance

## Production Build

```bash
# Build client
cd client && npm run build

# Start server (serves built client)
cd server && npm start
```

Server runs on `http://localhost:3001` by default.

## Example Workflow

1. **Tenant reports HVAC issue**: Goes to Tenant Portal → selects their unit → "New Request" → category: HVAC → describes "It's getting too hot, thermostat set to 70 but not cooling" → submits
2. **Manager receives request**: Manager Dashboard shows new open work order → manager assigns to "HVAC Team" → sets status to "In Progress"
3. **Manager checks BAS/HVAC**: After fixing, manager updates status to "Completed" → adds response: "We've inspected the HVAC unit and recharged the refrigerant. The system should now maintain proper temperature."
4. **Tenant sees response**: Tenant Portal shows green "Management Response" banner on their request

## Emergency Flow

1. Tenant checks "Mark as Emergency" when submitting
2. Manager sees red pulsing banner at top of screen + audio alert
3. Manager Dashboard highlights emergency orders in red
4. Manager responds immediately via message thread
