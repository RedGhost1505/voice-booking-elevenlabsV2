import os
from dataclasses import dataclass


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "postgresql://app:app@localhost:5432/restaurant")
    # Render entrega postgres:// o postgresql://; SQLAlchemy necesita saber que usamos psycopg 3.
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix) :]
    return url


@dataclass(frozen=True)
class Config:
    database_url: str
    agent_tool_secret: str
    elevenlabs_api_key: str
    elevenlabs_agent_id: str
    sessions_per_ip: str
    sessions_total: str

    @classmethod
    def from_env(cls) -> "Config":
        return cls(
            database_url=_database_url(),
            agent_tool_secret=os.getenv("AGENT_TOOL_SECRET", ""),
            elevenlabs_api_key=os.getenv("ELEVENLABS_API_KEY", ""),
            elevenlabs_agent_id=os.getenv("ELEVENLABS_AGENT_ID", ""),
            sessions_per_ip=os.getenv("SESSIONS_PER_IP", "3 per hour"),
            sessions_total=os.getenv("SESSIONS_TOTAL", "20 per day"),
        )
