# DriveGuard AI - Smart Driver Safety System

## Overview
AI-powered drowsiness detection and driver safety monitoring system with real-time sensor fusion, webcam eye tracking, and fatigue risk analysis. Built as a full-stack application with Express backend and React frontend.

## Architecture
- **Frontend**: React + TypeScript + TailwindCSS + Shadcn UI components
- **Backend**: Express.js with PostgreSQL (Drizzle ORM)
- **AI/ML**: TensorFlow.js with MediaPipe FaceMesh for browser-based eye detection
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state, React useState for local state

## Key Features
- Real-time webcam-based eye detection using TensorFlow.js face landmarks
- Multi-sensor simulation (IR, light, CO2)
- Steering sensor with conditional display (shows "DISABLED" badge when sensor not connected, live data when connected)
- Steering sensor toggle button in header toolbar
- Sensor fusion algorithm with weighted fatigue risk index
- Emergency contact button with setup modal (localStorage), shown as "Call [name]" on critical alerts
- Audio alarm system using generated WAV file (HTML5 Audio) with voice synthesis alerts
- Interactive drowsiness simulator slider
- Real-time fatigue timeline chart
- Alert system with critical overlay
- Driving session history with database persistence
- Dark/light theme toggle

## Project Structure
- `client/src/pages/Dashboard.tsx` - Main dashboard page
- `client/src/components/` - All UI components (FatigueGauge, WebcamFeed, SensorPanel, etc.)
- `client/src/lib/sensorSimulator.ts` - Sensor simulation engine & fatigue calculation
- `client/src/lib/eyeDetection.ts` - TensorFlow.js face/eye detection
- `server/routes.ts` - API endpoints
- `server/storage.ts` - Database operations
- `server/db.ts` - Database connection
- `server/seed.ts` - Seed data
- `shared/schema.ts` - Drizzle schema & Zod validation

## API Endpoints
- `GET /api/sessions` - List driving sessions
- `POST /api/sessions` - Create new session
- `PATCH /api/sessions/:id` - Update session
- `GET /api/alerts` - List alert logs
- `POST /api/alerts` - Create alert log

## Database Tables
- `driving_sessions` - Tracks monitoring sessions with fatigue stats
- `alert_logs` - Records fatigue/safety alerts with sensor data snapshots
