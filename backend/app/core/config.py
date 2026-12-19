from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "PromptPilot API"
    debug: bool = False
    api_prefix: str = "/api/v1"
    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_database: str = "promptpilot"
    groq_api_key: str = ""
    upload_dir: str = "uploads"
    output_dir: str = "outputs"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
