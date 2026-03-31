# ============================================
# test_api.py — Test GreenGuard AI API
# ============================================

import requests
import json

BASE_URL = "http://localhost:5000"

print("=" * 65)
print("🧪 TESTING GREENGUARD AI API")
print("=" * 65)

# ---- Test 1: Home ----
print("\n1️⃣ Testing Home (/)...")
r = requests.get(f"{BASE_URL}/")
print(f"   Status: {r.status_code}")
print(f"   Response: {json.dumps(r.json(), indent=2)}")

# ---- Test 2: Health ----
print("\n2️⃣ Testing Health (/health)...")
r = requests.get(f"{BASE_URL}/health")
print(f"   Status: {r.status_code}")
print(f"   Response: {json.dumps(r.json(), indent=2)}")

# ---- Test 3: Greenwash Claim ----
print("\n3️⃣ Testing Greenwash Claim...")
r = requests.post(
    f"{BASE_URL}/predict",
    json={"text": "We are committed to a greener future for all."}
)
result = r.json()
print(f"   Status: {r.status_code}")
print(f"   Verdict:    {result['label']}")
print(f"   Risk Score: {result['risk_score']}%")
print(f"   Confidence: {result['confidence']}%")
print(f"   Indicators: {result['indicators']}")

# ---- Test 4: Genuine Claim ----
print("\n4️⃣ Testing Genuine Claim...")
r = requests.post(
    f"{BASE_URL}/predict",
    json={"text": "CO2 emissions reduced by 45% since 2018 baseline, verified by DNV."}
)
result = r.json()
print(f"   Status: {r.status_code}")
print(f"   Verdict:    {result['label']}")
print(f"   Risk Score: {result['risk_score']}%")
print(f"   Confidence: {result['confidence']}%")
print(f"   Indicators: {result['indicators']}")

# ---- Test 5: Batch Prediction ----
print("\n5️⃣ Testing Batch Prediction...")
r = requests.post(
    f"{BASE_URL}/batch",
    json={
        "claims": [
            "We are committed to sustainability.",
            "Reduced CO2 by 32% vs 2019 baseline, ISO 14064 verified.",
            "Our eco-friendly products help the planet.",
            "Scope 1 emissions: 12,500 tCO2e, audited by EY.",
            "We believe in a better tomorrow."
        ]
    }
)
result = r.json()
print(f"   Status: {r.status_code}")
print(f"   Summary: {json.dumps(result['summary'], indent=2)}")
print(f"\n   Individual Results:")
for i, res in enumerate(result['results']):
    print(f"   {i+1}. {res['label']:10s} | Risk: {res['risk_score']:5.1f}% | {res['text'][:50]}...")

print("\n" + "=" * 65)
print("🎉 ALL TESTS COMPLETE!")
print("=" * 65)