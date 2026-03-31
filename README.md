# 🌿 GreenGuard AI — ESG Greenwashing Detector

> **Detect deceptive corporate sustainability claims instantly using advanced NLP and Machine Learning.**

[![Python](https://img.shields.io/badge/Python-3.9+-blue.svg)](https://www.python.org/downloads/)
[![Flask](https://img.shields.io/badge/Flask-3.0.0-green.svg)](https://flask.palletsprojects.com/)
[![XGBoost](https://img.shields.io/badge/XGBoost-2.0.3-orange.svg)](https://xgboost.readthedocs.io/)
[![Frontend](https://img.shields.io/badge/Frontend-Vanilla_JS-yellow.svg)]()

## 📖 Overview
**GreenGuard AI** is a full-stack platform designed to empower investors, analysts, and regulators by instantly verifying corporate Environmental, Social, and Governance (ESG) promises. 

By utilizing a proprietary ensemble of machine learning models and Natural Language Processing (NLP) heuristics, GreenGuard scans text excerpts from annual reports or marketing materials to detect unsubstantiated claims, vague language, and highly anomalous patterns indicative of **greenwashing**.

## ✨ Key Features
* **Real-Time Risk Scoring**: Upload a claim and receive an instant Risk Score (Minimal to High Risk) assessing its authenticity.
* **Component Metrics**: Breaks down the text into Vagueness, Sentiment, Specificity, and Verification.
* **Topic Modeling**: Automatically categorizes the claim's overarching theme without manual keywords.
* **Anomaly Detection**: Flags highly unusual phrasing or metric combinations that deviate from standard ESG reporting.
* **Batch Processing**: Send multiple claims via API for rapid, bulk analysis.
* **Premium Dashboard**: A sleek, dark-mode, fintech-style UI built with vanilla web technologies.

---

## 🏗 Technology Stack

**Frontend (Decoupled Client)**
* HTML5 & CSS3 (Custom Variables, CSS Grid/Flexbox)
* Vanilla JavaScript (`app.js`, `api.js`, `charts.js`, `particles.js`)
* Fonts: Inter, Plus Jakarta Sans, JetBrains Mono

**Backend (API Server)**
* **Framework:** Python Flask (`flask=3.0.0`, `flask-cors`)
* **Deployment:** Ready for WSGI via `gunicorn=21.2.0`

**Machine Learning & NLP Engine**
* **Core Classifier:** XGBoost (`best_model_v2.pkl`)
* **Clustering & Dim Reduction:** K-Means + TruncatedSVD
* **Topic Modeling:** Latent Dirichlet Allocation (LDA)
* **Anomaly Detection:** Isolation Forest 
* **NLP Processing:** NLTK (Lemmatization, Stopwords) + TextBlob (Sentiment Analysis) + TF-IDF Vectorization
* **Data Manipulation:** NumPy, Pandas, SciPy

---

## 🧠 The Machine Learning Pipeline
1. **Extraction:** NLTK cleans the text, and ReGeX heuristics extract 26 custom features (e.g., specific number counts, certification tracking, vague verb ratios).
2. **Vectorization:** TF-IDF represents the semantic weight of the vocabulary, while a Standard Scaler normalizes the custom numeric features.
3. **Prediction:** The XGBoost Classifier processes the sparse matrix to calculate the probability of the claim being Genuine or Greenwash, blending it with a heuristic penalty for the final Risk Score.
4. **Contextualization:** Unsupervised models (K-Means, LDA, Isolation Forest) execute in parallel to categorize the topic, group the claim into behavioral clusters, and flag structural anomalies.

---

## 🌍 Cloud Deployment (Production)

This project uses a decoupled architecture allowing for completely free, fully-managed deployment.

### 1. Backend (Render.com)
The Flask API and Machine Learning models are designed to be deployed as a Web Service on **Render**.
* Connect the repository to Render.
* **Root Directory:** `greenguard-api`
* **Build Command:** `pip install -r requirements.txt`
* **Start Command:** `gunicorn app:app`

### 2. Frontend (Vercel)
The vanilla frontend is designed for incredibly fast global edge-delivery via **Vercel**.
* Before deploying, update `API_BASE` in `Greenguard ai web/js/api.js` to point to your new live Render URL.
* Connect the repository to Vercel.
* **Root Directory:** `Greenguard ai web`
* No build commands are required.

---

## 🚀 Local Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/greenguard-ai.git
cd greenguard-ai
```

### 2. Start the Backend (API)
Navigate to the API folder, install the necessary Python packages, and run the Flask server:
```bash
cd greenguard-api
pip install -r requirements.txt
python app.py
```

### 3. Start the Frontend (UI)
Open a new terminal. You can serve the frontend folder using your preferred static file server (e.g., Python's built-in http.server or Live Server in VS Code):
```bash
cd "Greenguard ai web"
python -m http.server 8000
```
## 🌐 API Endpoints

The Flask backend provides the following RESTful endpoints:

GET /health - Returns the operational status and loaded model information.
POST /predict - Accepts {"text": "claim string"} and returns the full analysis suite.
POST /batch - Accepts {"claims": ["claim 1", "claim 2"]} and returns bulk predictions and summary statistics.


