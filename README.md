# BigQuery Release Notes Hub & Social Compiler

A modern, high-fidelity web application built using a Python Flask backend and plain vanilla HTML, JavaScript, and CSS (with glassmorphic dark-theme aesthetics) that fetches, parses, searches, filters, and shares BigQuery release notes to X (formerly Twitter).

## Core Features
1. **Live XML Feed Fetching**: Automatically fetches live BigQuery release notes from the official RSS/Atom feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`).
2. **Fine-grained Item Parsing**: Dynamically parses the day-based Atom entries into distinct, categorized updates (e.g. *Feature*, *Change*, *Announcement*, *Issue*, *Breaking*, and *General*).
3. **Advanced Filtering & Search**: Filter updates in real-time by text query, date sorting (newest/oldest), or multi-select categories.
4. **Single-Update Composer**: Instantly craft an optimized tweet (under 280 characters) for a specific update with smart text truncation and hashtags.
5. **Multi-Select Compiler**: Check multiple checkboxes to aggregate and compile a summary tweet of multiple release notes, automatically keeping the combined length under 280 characters.
6. **Live Tweet Preview**: See exactly how your post will look with a Twitter UI mock-up card that updates in real-time.
7. **One-click Sharing**: Fast "Copy to Clipboard" with toast feedback, and direct "Tweet on X" intent redirection.

## Project Structure
```
bq-release-notes/
├── app.py                  # Flask server and XML parser
├── requirements.txt        # Python dependencies
├── README.md               # Documentation
├── static/
│   ├── css/
│   │   └── style.css       # Glassmorphism, animations, custom inputs, colors
│   └── js/
│       └── app.js          # Client-side state, filters, composer logic, clipboard, modals
└── templates/
    └── index.html          # Semantic HTML layout with X composer modal
```

## Running the Application Locally

1. **Activate the Virtual Environment**:
   ```bash
   source venv/bin/activate
   ```
2. **Start the Flask Server**:
   ```bash
   python app.py
   ```
3. **Open in Browser**:
   Open [http://localhost:8080](http://localhost:8080) in your web browser.
