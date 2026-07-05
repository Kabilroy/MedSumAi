# MedSum AI 🩺📊
### Medical Report Summarization, JSON Extraction, & Chronological Trend Plotter

**MedSum AI** is an advanced, full-stack, clinical-grade medical document assistant. Powered by Google Gemini and a robust hybrid data layer, it streamlines medical comprehension, automates structured data extraction, plots chronological bio-marker trends, and facilitates context-aware medical Q&A—all within an eye-safe, responsive clinical dashboard.

---

## 🌟 Key Features

### 1. Multi-Mode Document Processing
*   **Summarize**: Dynamically adjusts terminology based on the target audience.
    *   *Patient-Friendly*: Focuses on simple explanations, empathy, and clear definitions.
    *   *Clinician*: Focuses on high-density medical terminology, quick summaries, and structural findings.
    *   *Translate*: Instantly translates outputs into Spanish, Mandarin, Hindi, or Arabic.
    *   *Audio-Friendly*: Produces plain prose formatting highly optimized for text-to-speech (TTS) screen readers.
*   **Extract JSON**: Automatically pulls structured medical entities, clinical codes, vital statistics, and key diagnostic metrics into a download-ready JSON layout.
*   **Trends Tracking**: Parses serial medical reports (vitals, CBC, lipid panels, MRI metrics) and automatically plots measurements chronologically on a beautiful, interactive timeline.
*   **Q&A Chat**: Engage with a virtual clinical assistant in real-time to interrogate your medical reports, ask clarifying questions, and clarify terminology.

### 2. Clinical-Grade Privacy & Guardrails
*   **PII Reduction**: Automatic server-side detection and redacting/generalizing of sensitive patient-identifying data (names, phone numbers, exact dates of birth, MRNs, addresses).
*   **Security Sandboxing**: Run secure offline parsing with local sandbox heuristics, or connect a Gemini key for production-grade live AI features.

### 3. High-Performance Architecture
*   **Express + Vite Integration**: Rapid development and robust static file delivery.
*   **Flexible Storage Engine**: Production-ready MySQL adapter with seamless local file fallback (`local_db.json`) if a relational database isn't provisioned.
*   **Responsive Glowing Interface**: Eye-safe dark mode themes featuring intuitive layouts, fluid page animations, and high contrast typography tailored for clinicians and patients.

---

## 🛠️ Technology Stack

*   **Frontend**: React (Vite), Tailwind CSS, Lucide Icons, Recharts & D3 for interactive telemetry plotting.
*   **Backend**: Node.js, Express.js, TypeScript.
*   **AI Engine**: `@google/genai` (Google Gemini SDK).
*   **Database**: MySQL (via `mysql2/promise`) with a local JSON File DB auto-fallback.

---

## 🚀 Getting Started

### Prerequisites
*   **Node.js**: v18.0.0 or higher.
*   **MySQL Database** *(Optional)*: Auto-detects and falls back to a flat-file database if a server is not present.

### Installation

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/your-username/medsum-ai.git
    cd medsum-ai
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Configure Environment Variables**:
    Create a `.env` file in the root directory:
    ```env
    # Node Environment
    NODE_ENV=production
    PORT=3000

    # Google Gemini Configuration
    GEMINI_API_KEY=your_gemini_api_key_here

    # MySQL Configuration (Optional - falls back to local_db.json)
    DB_HOST=localhost
    DB_PORT=3306
    DB_USER=root
    DB_PASSWORD=your_password
    DB_NAME=USER
    ```

### Execution

*   **Development Mode**:
    ```bash
    npm run dev
    ```
    Runs the full-stack server using `tsx` on port `3000` with hot-module reloading.

*   **Production Build & Start**:
    ```bash
    npm run build
    npm run start
    ```
    Compiles the backend server into a bundle (`dist/server.cjs`) and launches the optimized client build.

---

## 🔒 Security & Compliance Disclaimer

*   **No Medical Advice**: MedSum AI is designed for informational, diagnostic assistance, and data aggregation purposes only. It does not replace professional medical evaluations.
*   **Data Sovereignty**: When deployed within local private networks, all document processing can run inside sandboxed environments to comply with strict HIPAA and GDPR sanitization requirements.
