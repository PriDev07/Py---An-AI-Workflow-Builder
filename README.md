# 🌌 Py — Galaxy.ai Workflow Builder Clone

`Py` is a premium, full-stack AI Workflow Builder clone of Galaxy.ai. It allows users to design, persist, import/export, and execute complex multi-modal AI pipelines on an interactive canvas. The application is built using Next.js 16 (App Router), React Flow v12, PostgreSQL (via Prisma), Clerk Authentication, and orchestrated asynchronously via Trigger.dev.

---

## 🔗 Project Links

*   **Live Deployed Application**: [py-tau-gules.vercel.app](https://py-tau-gules.vercel.app/)
*   **Demo Video**: [Google Drive Video](https://drive.google.com/file/d/1MHKXYJfMLfC36nxe9e13gidMdFiLayrr/view?usp=sharing)
*   **GitHub Repository**: [GitHub Source Code](https://github.com/PriDev07/Py---An-AI-Workflow-Builder)

---

## 🚀 Key Features

*   **Interactive Visual Canvas**: Built with `@xyflow/react` (React Flow v12) featuring a custom dot grid, panning, zoom controllers, fit-view support, and custom-styled connection handles.
*   **Type-Safe Node Connections**: Automatically matches connection colors to data types:
    *   🔵 **Blue Handles/Edges** for Image inputs/outputs.
    *   🟠 **Orange Handles/Edges** for generative text.
    *   🟢 **Green Handles/Edges** for numeric coordinates.
    *   🟣 **Purple Handles/Edges** for untyped/fallback media files.
*   **DAG Validation**: Enforces strict Directed Acyclic Graph rules to prevent circular loops during wiring.
*   **Pre-placed Core Nodes**: Canvas initializes with non-deletable `Request Inputs` and `Response` terminals.
*   **Custom AI & Media Components**:
    *   `Request Inputs Node`: Defines text fields or image files to kickstart workflows.
    *   `Gemini 2.5 Flash Node`: Resolves prompts and multi-modal image vision inputs using the Google Gemini API.
    *   `Crop Image Node`: Downloads image sources, crops boundaries with FFmpeg, and uploads the crop results back to Transloadit.
*   **Execution Modes**:
    *   `Full Run`: Executes the entire canvas graph.
    *   `Partial Run`: Executes only selected/highlighted sibling nodes.
    *   `Single Node Run`: Runs a single node independently directly from its header button.
*   **Parallel Execution Queue**: Sibling nodes execute simultaneously in parallel. Slower nodes (like the Crop Image node which includes a mandatory 30s delay) do not block faster parallel branches from completing and displaying results.
*   **Workflow Persistence & Badges**: Workflows and execution history are persisted in PostgreSQL. Nodes display status badges (`IDLE`, `RUNNING`, `SUCCESS`, `FAILED`) and pulsating type-specific glows while execution is in progress.
*   **Property Inspector & Sidebar Trace**: An inspector sidebar shows node inputs and parameter sliders. An execution history drawer lists previous runs, expanding to trace status metrics for every node.
*   **Undo/Redo & JSON Schema**: Canvas history tracks states for undo/redo commands. Supports importing/exporting full workflow configurations as JSON schemas.

---

## 🛠 Tech Stack

*   **Framework**: Next.js 16 (React 19, Turbopack)
*   **Orchestration**: Trigger.dev v3 (Task Queue Manager)
*   **Database**: PostgreSQL + Prisma ORM
*   **Authentication**: Clerk Auth
*   **Canvas Library**: React Flow v12 (`@xyflow/react`)
*   **State Management**: Zustand
*   **File Storage Integration**: Transloadit / Uppy
*   **Styling**: Tailwind CSS v4 + Custom globals.css
*   **Validation**: Zod (API Route Schema Validation)
*   **Language**: TypeScript (Strict Mode)

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory:

```env
# Database Connections
DATABASE_URL="postgresql://user:password@localhost:5432/py_db?schema=public"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."

# Clerk Redirects
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"

# Trigger.dev Integration
TRIGGER_API_KEY="tr_dev_..."
NEXT_PUBLIC_TRIGGER_PUBLIC_API_KEY="tr_pub_..."

# Transloadit Credentials
NEXT_PUBLIC_TRANSLOADIT_KEY="..."
TRANSLOADIT_SECRET="..."

# Gemini AI API Key
GEMINI_API_KEY="..."
```

---

## 📦 Local Setup & Installation

### 1. Prerequisites
Make sure you have installed:
*   [Node.js](https://nodejs.org) (v18.x or later)
*   [PostgreSQL](https://www.postgresql.org) database running locally or hosted on Neon
*   [FFmpeg](https://ffmpeg.org) installed on your system path (needed for local image cropping tasks)

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Database Schema
Generate the Prisma Client and run PostgreSQL schema migrations:
```bash
npx prisma generate
npx prisma migrate dev --name init
```

### 4. Setup Trigger.dev
Initialize and run the Trigger.dev development environment to capture asynchronous task execution queues:
```bash
npx trigger.dev@latest init
npx trigger.dev@latest dev
```

### 5. Start Application Dev Server
Run the local Next.js dev server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📐 Task Execution Architecture

```mermaid
graph TD
    A[User clicks Run Workflow] -->|POST api/runs| B[Create Db Run Record]
    B -->|Trigger async task| C[Trigger.dev: run-workflow]
    C -->|Identify Node Topology| D[Resolve Inputs & Sort DAG]
    D -->|Promise.all Sibling Nodes| E[Parallel Execution Queue]
    E -->|Execute Gemini| F[execute-gemini subtask]
    E -->|Execute Crop| G[execute-crop-image subtask]
    F -->|Gemini API text/vision| H[Update Node status SUCCESS/FAILED]
    G -->|FFmpeg + Transloadit upload| H
    H -->|RealtimeSync websocket| I[Canvas Nodes update loaders and glows]
    H -->|Save Results to DB| J[Persisted History log trace]
```
Workflows are executed asynchronously via Trigger.dev. When a user runs a canvas, the dashboard initiates a realtime websocket listener (`RealtimeSync`). Sibling nodes run in parallel. A slower node execution (like the Crop node with its 30s delay) is executed concurrently with Gemini nodes, and progress is updated dynamically on the frontend.
