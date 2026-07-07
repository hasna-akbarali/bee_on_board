import chromadb

_client = None


def get_chroma_client() -> chromadb.Client:
    """Return a singleton in-memory ChromaDB client."""
    global _client
    if _client is None:
        _client = chromadb.Client()
    return _client


def store_chunks(client: chromadb.Client, session_id: str, text: str) -> None:
    """Split *text* into ~500-character chunks and upsert into the session collection."""
    collection = client.get_or_create_collection(name=f"session_{session_id}")

    # Use the current count as a base offset so new chunks don't overwrite
    # chunks that were added by a previous upload to the same session.
    existing_count = collection.count()

    chunk_size = 500
    chunks: list[str] = []
    for i in range(0, len(text), chunk_size):
        chunk = text[i : i + chunk_size].strip()
        if chunk:
            chunks.append(chunk)

    if not chunks:
        return

    collection.upsert(
        documents=chunks,
        ids=[f"chunk_{existing_count + i}" for i in range(len(chunks))],
    )


def query_chunks(
    client: chromadb.Client,
    session_id: str,
    query: str,
    n: int = 5,
) -> list[str]:
    """Query the session collection and return the top-n document strings."""
    try:
        collection = client.get_collection(name=f"session_{session_id}")
    except Exception:
        return []

    results = collection.query(
        query_texts=[query],
        n_results=min(n, collection.count()),
    )

    docs = results.get("documents", [[]])[0]
    return docs
