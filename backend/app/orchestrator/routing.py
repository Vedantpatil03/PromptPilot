def select_agent(request: str) -> str:
    text = request.lower()
    if any(word in text for word in ("research", "search", "find")):
        return "research"
    if any(word in text for word in ("file", "pdf", "document")):
        return "document"
    return "planning"
