# backend/app/ml/matching.py
try:
    from sentence_transformers import SentenceTransformer
    import numpy as np
    from sklearn.metrics.pairwise import cosine_similarity
    model = SentenceTransformer('all-MiniLM-L6-v2')
except Exception:
    model = None

def embed_text(texts):
    if model is None:
        raise RuntimeError("sentence-transformers not installed")
    if isinstance(texts, str):
        texts = [texts]
    return model.encode(texts, convert_to_numpy=True)

def similarity_score(text1, text2):
    e1 = embed_text(text1)
    e2 = embed_text(text2)
    return float(cosine_similarity(e1, e2)[0][0])
