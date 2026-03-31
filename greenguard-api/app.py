# ============================================
# 🌿 GREENGUARD AI — Flask API
# app.py
# ============================================

# ---- Standard Library ----
import os
import re
from datetime import datetime

# ---- Data & Math ----
import numpy as np
import pandas as pd
from scipy import sparse

# ---- Flask ----
from flask import Flask, request, jsonify
from flask_cors import CORS

# ---- ML & NLP ----
import pickle
from textblob import TextBlob
from sklearn.preprocessing import StandardScaler
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.decomposition import LatentDirichletAllocation, TruncatedSVD
from sklearn.ensemble import IsolationForest
from xgboost import XGBClassifier

# ---- NLTK ----
import nltk
from nltk.stem import WordNetLemmatizer
from nltk.corpus import stopwords

nltk.download('punkt', quiet=True)
nltk.download('stopwords', quiet=True)
nltk.download('wordnet', quiet=True)
nltk.download('punkt_tab', quiet=True)


# ============================================
# FLASK APP SETUP
# ============================================

app = Flask(__name__)
CORS(app)


# ============================================
# LOAD ALL MODELS
# ============================================

print("🔄 Loading models...")

with open("best_model_v2.pkl", "rb") as f:
    best_model = pickle.load(f)
print("   ✅ Best Model loaded")

with open("scaler_v2.pkl", "rb") as f:
    scaler = pickle.load(f)
print("   ✅ Scaler loaded")

with open("tfidf_vectorizer_v2.pkl", "rb") as f:
    tfidf_vectorizer = pickle.load(f)
print("   ✅ TF-IDF Vectorizer loaded")

with open("feature_names_v2.pkl", "rb") as f:
    feature_info = pickle.load(f)
print("   ✅ Feature Names loaded")

with open("kmeans_model.pkl", "rb") as f:
    kmeans_model = pickle.load(f)
print("   ✅ K-Means loaded")

with open("lda_model.pkl", "rb") as f:
    lda_model = pickle.load(f)
print("   ✅ LDA loaded")

with open("isolation_forest.pkl", "rb") as f:
    iso_forest = pickle.load(f)
print("   ✅ Isolation Forest loaded")

with open("svd_model.pkl", "rb") as f:
    svd_model = pickle.load(f)
print("   ✅ SVD Model loaded")

df_features = pd.read_csv("greenguard_features.csv")
print(f"   ✅ Dataset loaded ({len(df_features)} claims)")

custom_feature_cols = feature_info['custom_features']
n_custom = feature_info['n_custom']

print("✅ All models loaded successfully!\n")


# ============================================
# WORD LISTS
# ============================================

VAGUE_VERBS_LIST = [
    'committed', 'strive', 'aim', 'hope', 'aspire', 'believe',
    'working towards', 'dedicated', 'passionate', 'care',
    'endeavor', 'pledge', 'promise', 'envision', 'seek'
]

EMOTIONAL_WORDS_LIST = [
    'passionate', 'deeply', 'proud', 'excited', 'thrilled',
    'love', 'heart', 'dream', 'inspire', 'amazing',
    'incredible', 'wonderful', 'fantastic', 'beautiful', 'hope',
    'believe', 'care', 'commitment', 'dedicated', 'devoted'
]

UNIT_LIST = [
    'kwh', 'mwh', 'gwh', 'tonnes', 'tons', 'metric tons',
    'kg', 'liters', 'litres', 'gallons', 'cubic meters',
    'megawatts', 'gigawatts', 'joules', 'btu'
]

CERT_LIST = [
    'iso', 'certified', 'certification', 'verified', 'audited',
    'third-party', 'independent', 'accredited', 'compliant',
    'gri', 'sasb', 'tcfd', 'cdp', 'sbti', 'leed', 'breeam'
]

ACTION_WORDS_LIST = [
    'reduced', 'achieved', 'implemented', 'installed', 'measured',
    'completed', 'invested', 'eliminated', 'decreased', 'increased',
    'saved', 'generated', 'deployed', 'built', 'delivered'
]


# ============================================
# HELPER FUNCTIONS
# ============================================

lemmatizer = WordNetLemmatizer()
stop_words = set(stopwords.words('english'))


def preprocess_text(text):
    """Match the processed_text column from Step 3."""
    if not isinstance(text, str):
        return ''

    text = text.lower().strip()
    text = re.sub(r'[^\w\s]', ' ', text)
    text = re.sub(r'\d+', '', text)
    text = re.sub(r'\s+', ' ', text).strip()

    words = text.split()
    words = [lemmatizer.lemmatize(w) for w in words
             if w not in stop_words and len(w) > 2]

    return ' '.join(words)


def extract_features_for_new_claim(text):
    """Extract 26 custom features for a NEW claim."""
    if not isinstance(text, str) or len(text.strip()) == 0:
        return {feat: 0 for feat in custom_feature_cols}

    text_lower = text.lower()
    words = text_lower.split()
    word_count = max(len(words), 1)

    sentences = re.split(r'[.!?]+', text)
    sentences = [s.strip() for s in sentences if s.strip()]
    sentence_count = max(len(sentences), 1)

    numbers = re.findall(r'\d+\.?\d*', text)
    blob = TextBlob(text)

    vague_verb_count = sum(1 for v in VAGUE_VERBS_LIST if v in text_lower)
    action_count = sum(1 for a in ACTION_WORDS_LIST if a in text_lower)

    has_any_number = len(numbers) > 0
    has_any_percent = bool(re.search(r'\d+\.?\d*\s*%', text))
    has_any_cert = any(c in text_lower for c in CERT_LIST)

    # Estimate vagueness
    if not has_any_number and not has_any_percent and not has_any_cert:
        estimated_vagueness = 1.0
    elif has_any_number and has_any_cert:
        estimated_vagueness = 0.0
    elif has_any_number:
        estimated_vagueness = 0.25
    else:
        estimated_vagueness = 0.5

    features = {
        'vagueness_score': estimated_vagueness,
        'number_count': len(numbers),
        'percentage_count': len(re.findall(r'\d+\.?\d*\s*%', text)),
        'currency_count': (
            len(re.findall(r'[$€£¥₹]', text)) +
            len(re.findall(
                r'\b(dollar|euro|pound|usd|eur|gbp|million|billion)\b',
                text_lower
            ))
        ),
        'unit_count': sum(1 for u in UNIT_LIST if u in text_lower),
        'year_ref_count': len(re.findall(r'\b(19|20)\d{2}\b', text)),
        'numerical_density': len(numbers) / word_count,
        'has_specific_data': int(len(numbers) >= 2),
        'polarity': blob.sentiment.polarity,
        'subjectivity': blob.sentiment.subjectivity,
        'emotional_word_count': sum(
            1 for e in EMOTIONAL_WORDS_LIST if e in text_lower
        ),
        'is_overly_positive': int(blob.sentiment.polarity > 0.5),
        'is_highly_subjective': int(blob.sentiment.subjectivity > 0.6),
        'word_count': word_count,
        'sentence_count': sentence_count,
        'avg_sentence_length': word_count / sentence_count,
        'avg_word_length': np.mean([len(w) for w in words]),
        'comma_count': text.count(','),
        'comma_density': text.count(',') / word_count,
        'has_colon': int(':' in text),
        'has_third_party': int(any(
            tp in text_lower for tp in [
                'third-party', 'third party', 'independent',
                'audited', 'verified', 'external'
            ]
        )),
        'cert_count': sum(1 for c in CERT_LIST if c in text_lower),
        'has_scope_ref': int(bool(re.search(r'scope\s*[123]', text_lower))),
        'vague_verb_count': vague_verb_count,
        'has_units': int(any(u in text_lower for u in UNIT_LIST)),
        'action_vague_ratio': action_count / max(vague_verb_count, 1)
    }

    return features


# ============================================
# MAIN PREDICTION FUNCTION
# ============================================

def predict_claim(text):
    """Main prediction function."""

    # Check dataset first
    match = df_features[df_features['claim_text'].str.strip() == text.strip()]

    if len(match) > 0:
        custom_vals = match[custom_feature_cols].values
        processed = match['processed_text'].values[0]
        source = 'dataset'
    else:
        feat_dict = extract_features_for_new_claim(text)
        custom_vals = np.array([[feat_dict[f] for f in custom_feature_cols]])
        processed = preprocess_text(text)
        source = 'new_claim'

    # Scale + TF-IDF + Combine
    custom_scaled = scaler.transform(custom_vals)
    tfidf_vals = tfidf_vectorizer.transform([str(processed)])
    X_final = sparse.hstack([sparse.csr_matrix(custom_scaled), tfidf_vals])

    # Predict
    prediction = best_model.predict(X_final)[0]
    probability = best_model.predict_proba(X_final)[0]

    greenwash_prob = float(probability[0])
    genuine_prob = float(probability[1])

    # Calculate heuristic penalty to populate Medium/Low risk tiers
    if source == 'new_claim':
        v = feat_dict.get('vagueness_score', 0.5)
        no_cert = 1 if feat_dict.get('has_third_party', 0) == 0 and feat_dict.get('cert_count', 0) == 0 else 0
        no_data = 1 if feat_dict.get('has_specific_data', 0) == 0 else 0
        
        penalty = (v * 0.4) + (no_cert * 0.3) + (no_data * 0.3)
        blended = (greenwash_prob * 0.5) + (penalty * 0.5)
    else:
        blended = greenwash_prob
        
    risk_score = round(blended * 100, 2)

    # Risk level
    if risk_score >= 75:
        risk_level = 'HIGH RISK'
    elif risk_score >= 50:
        risk_level = 'MODERATE RISK'
    elif risk_score >= 25:
        risk_level = 'LOW RISK'
    else:
        risk_level = 'MINIMAL RISK'

    # Cluster + Topic + Anomaly
    X_pca = svd_model.transform(X_final)
    cluster = int(kmeans_model.predict(X_pca)[0])
    anomaly_score = float(iso_forest.decision_function(X_pca)[0])
    is_anomaly = bool(iso_forest.predict(X_pca)[0] == -1)

    topic_dist = lda_model.transform(tfidf_vals)[0]
    dominant_topic = int(topic_dist.argmax())

    # Indicators
    indicators = []

    if source == 'dataset':
        vals = match.iloc[0]
    else:
        vals = feat_dict

    if vals.get('vagueness_score', 0) > 0.5:
        indicators.append('High vague language detected')
    if vals.get('number_count', 0) == 0:
        indicators.append('No numerical evidence found')
    if vals.get('has_third_party', 0) == 0:
        indicators.append('No third-party verification')
    if vals.get('cert_count', 0) == 0:
        indicators.append('No certifications referenced')
    if vals.get('has_specific_data', 0) == 1:
        indicators.append('Contains specific data points')
    if vals.get('cert_count', 0) > 0:
        indicators.append('References certifications')
    if vals.get('percentage_count', 0) > 0:
        indicators.append('Contains percentage metrics')
    if vals.get('year_ref_count', 0) > 0:
        indicators.append('References specific years')
    if vals.get('has_scope_ref', 0) == 1:
        indicators.append('References emission scopes')
    if is_anomaly:
        indicators.append('ANOMALY: Unusual claim pattern')

    return {
        'text': text,
        'prediction': 'greenwash' if prediction == 0 else 'genuine',
        'label': 'GREENWASH' if prediction == 0 else 'GENUINE',
        'risk_score': risk_score,
        'risk_level': risk_level,
        'greenwash_probability': round(greenwash_prob * 100, 2),
        'genuine_probability': round(genuine_prob * 100, 2),
        'confidence': round(max(greenwash_prob, genuine_prob) * 100, 2),
        'cluster': cluster,
        'dominant_topic': dominant_topic,
        'is_anomaly': is_anomaly,
        'anomaly_score': round(anomaly_score, 4),
        'indicators': indicators,
        'source': source,
        'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    }


# ============================================
# API ROUTES
# ============================================

@app.route('/')
def home():
    """API Home — shows info."""
    return jsonify({
        'project': 'GreenGuard AI',
        'version': '2.0',
        'status': 'running',
        'endpoints': {
            '/predict': 'POST - Predict single claim',
            '/batch': 'POST - Predict multiple claims',
            '/health': 'GET - Check API health'
        }
    })


@app.route('/health')
def health():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'model': 'loaded',
        'dataset_size': len(df_features)
    })


@app.route('/predict', methods=['POST'])
def predict():
    """Predict single claim."""
    try:
        data = request.get_json()

        if not data or 'text' not in data:
            return jsonify({
                'error': 'Please provide "text" in JSON body'
            }), 400

        text = data['text']

        if not text or len(text.strip()) < 5:
            return jsonify({
                'error': 'Text too short. Minimum 5 characters.'
            }), 400

        result = predict_claim(text)
        return jsonify(result)

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/batch', methods=['POST'])
def batch_predict():
    """Predict multiple claims."""
    try:
        data = request.get_json()

        if not data or 'claims' not in data:
            return jsonify({
                'error': 'Please provide "claims" array in JSON body'
            }), 400

        claims = data['claims']

        if not isinstance(claims, list):
            return jsonify({
                'error': '"claims" must be an array'
            }), 400

        results = []
        for claim in claims:
            result = predict_claim(claim)
            results.append(result)

        # Summary
        gw_count = sum(1 for r in results if r['prediction'] == 'greenwash')
        gn_count = sum(1 for r in results if r['prediction'] == 'genuine')
        avg_risk = np.mean([r['risk_score'] for r in results])

        return jsonify({
            'results': results,
            'summary': {
                'total_claims': len(claims),
                'greenwash_count': gw_count,
                'genuine_count': gn_count,
                'average_risk_score': round(float(avg_risk), 2)
            }
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ============================================
# RUN SERVER
# ============================================

if __name__ == '__main__':
    print("=" * 50)
    print("🌿 GreenGuard AI API Starting...")
    print("=" * 50)
    print("📡 Endpoints:")
    print("   GET  http://localhost:5000/        → API info")
    print("   GET  http://localhost:5000/health   → Health check")
    print("   POST http://localhost:5000/predict  → Single prediction")
    print("   POST http://localhost:5000/batch    → Batch prediction")
    print("=" * 50)
    app.run(debug=True, port=5000)